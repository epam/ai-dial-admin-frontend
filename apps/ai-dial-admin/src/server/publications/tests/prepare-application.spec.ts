import { beforeEach, describe, expect, test, vi } from 'vitest';

import { DEFAULT_STAR_DEPENDENCY } from '@/src/components/Assets/Entities/Apps/ResourceDependencies/constants';
import { Token } from '@/src/models/auth';
import { ResourceAccess, ResourceDependency } from '@/src/models/dial/resource-dependency';
import { EnrichmentClients } from '@/src/server/publications/resolver/types';
import { ResourceType } from '@/src/types/resource-type';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { CoreResourceAction, CoreResourceType, SdkPublication } from '../models';
import { prepareApplicationPublication as prepareWithConsent } from '../prepare-application';

const dependency = (id: string, overrides: Partial<ResourceDependency> = {}): ResourceDependency => ({
  kind: 'dial.resourceLink',
  link_id: id,
  target: { url: `files/public/${id}` },
  access: [ResourceAccess.Read],
  ...overrides,
});

const publication: SdkPublication = {
  status: 'PENDING',
  resourceTypes: [CoreResourceType.APPLICATION],
  resources: [
    {
      action: CoreResourceAction.ADD,
      sourceUrl: 'applications/source/app__1',
      reviewUrl: 'applications/review/My%20app__1',
      targetUrl: 'applications/public/app__1',
    },
    { action: CoreResourceAction.ADD, sourceUrl: 'files/source/icon', reviewUrl: 'files/review/icon' },
  ],
};

describe('prepareApplicationPublication', () => {
  let clients: EnrichmentClients;
  const adminConsent = { grant: vi.fn() };
  const prepareApplicationPublication = (token: Token, publication: SdkPublication, clients: EnrichmentClients) =>
    prepareWithConsent(token, publication, clients, adminConsent);

  beforeEach(() => {
    adminConsent.grant.mockReset().mockResolvedValue({ success: true });
    clients = {
      getAsset: vi.fn().mockResolvedValue({ success: true, response: { name: 'app' }, etag: 'etag-1' }),
      updateAsset: vi.fn().mockResolvedValue({ success: true }),
      getBucket: vi.fn(),
      getFileMetadata: vi.fn(),
      uploadFile: vi.fn(),
      getSkillMetadata: vi.fn(),
      getProjectMetadata: vi.fn(),
    };
  });

  test('appends the default to the current review copy with its ETag', async () => {
    const existing = [dependency('first'), dependency('link', { delegate: true })];
    vi.mocked(clients.getAsset).mockResolvedValue({
      success: true,
      response: { resource_dependencies: existing },
      etag: 'v1',
    });

    expect(await prepareApplicationPublication(TOKEN_MOCK, publication, clients)).toEqual({ success: true });
    expect(clients.getAsset).toHaveBeenCalledWith(TOKEN_MOCK, 'review/My app__1', ResourceType.APPLICATION, '*');
    expect(clients.updateAsset).toHaveBeenCalledWith(
      TOKEN_MOCK,
      { resource_dependencies: [...existing, DEFAULT_STAR_DEPENDENCY] },
      ResourceType.APPLICATION,
      'v1',
    );
    expect(existing).toHaveLength(2);
    expect(adminConsent.grant).toHaveBeenCalledWith(TOKEN_MOCK, 'review/My app__1', [
      { path: 'files/public/first', access: [ResourceAccess.Read] },
      { path: '*', access: [ResourceAccess.Read, ResourceAccess.Write] },
    ]);
    expect(vi.mocked(clients.updateAsset).mock.invocationCallOrder[0]).toBeLessThan(
      adminConsent.grant.mock.invocationCallOrder[0],
    );
  });

  test('creates the declaration when it is absent', async () => {
    await prepareApplicationPublication(TOKEN_MOCK, publication, clients);
    expect(clients.updateAsset).toHaveBeenCalledWith(
      TOKEN_MOCK,
      { name: 'app', resource_dependencies: [DEFAULT_STAR_DEPENDENCY] },
      ResourceType.APPLICATION,
      'etag-1',
    );
  });

  test.each([
    ['all ID', dependency('all')],
    ['all delegated ID', dependency('all', { delegate: true })],
    ['star under another ID', dependency('other', { target: { url: '*' } })],
  ])('skips an existing %s without requiring an ETag', async (_, entry) => {
    vi.mocked(clients.getAsset).mockResolvedValue({ success: true, response: { resource_dependencies: [entry] } });
    expect(await prepareApplicationPublication(TOKEN_MOCK, publication, clients)).toEqual({ success: true });
    expect(clients.updateAsset).not.toHaveBeenCalled();
    if (entry.delegate) {
      expect(adminConsent.grant).not.toHaveBeenCalled();
    } else {
      expect(adminConsent.grant).toHaveBeenCalledWith(TOKEN_MOCK, 'review/My app__1', [
        { path: entry.target.url, access: entry.access },
      ]);
    }
  });

  test('fails when the declaration is full but permits a full declaration already containing all', async () => {
    const entries = Array.from({ length: 100 }, (_, index) => dependency(`item-${index}`));
    vi.mocked(clients.getAsset).mockResolvedValueOnce({
      success: true,
      response: { resource_dependencies: entries },
      etag: 'v1',
    });
    expect(await prepareApplicationPublication(TOKEN_MOCK, publication, clients)).toMatchObject({ success: false });
    vi.mocked(clients.getAsset).mockResolvedValueOnce({
      success: true,
      response: { resource_dependencies: [dependency('all'), ...entries.slice(1)] },
    });
    expect(await prepareApplicationPublication(TOKEN_MOCK, publication, clients)).toEqual({ success: true });
    expect(clients.updateAsset).not.toHaveBeenCalled();
  });

  test.each([undefined, '*'])('refuses to write without a real ETag: %s', async (etag) => {
    vi.mocked(clients.getAsset).mockResolvedValue({ success: true, response: {}, etag });
    expect(await prepareApplicationPublication(TOKEN_MOCK, publication, clients)).toMatchObject({ success: false });
    expect(clients.updateAsset).not.toHaveBeenCalled();
  });

  test('propagates read and conditional-write failures', async () => {
    vi.mocked(clients.getAsset).mockResolvedValueOnce({ success: false, status: 403 });
    expect(await prepareApplicationPublication(TOKEN_MOCK, publication, clients)).toMatchObject({ status: 403 });
    vi.mocked(clients.updateAsset).mockResolvedValueOnce({ success: false, status: 412 });
    expect(await prepareApplicationPublication(TOKEN_MOCK, publication, clients)).toMatchObject({ status: 412 });
  });

  test('retrying after an update does not append a second star', async () => {
    await prepareApplicationPublication(TOKEN_MOCK, publication, clients);
    vi.mocked(clients.getAsset).mockResolvedValue({
      success: true,
      response: { resource_dependencies: [DEFAULT_STAR_DEPENDENCY] },
      etag: 'v2',
    });
    await prepareApplicationPublication(TOKEN_MOCK, publication, clients);
    expect(clients.updateAsset).toHaveBeenCalledOnce();
    expect(adminConsent.grant).toHaveBeenCalledTimes(2);
  });

  test('prepares every application while ignoring attached files and deletes', async () => {
    const second = {
      action: CoreResourceAction.ADD_IF_ABSENT,
      sourceUrl: 'applications/source/other__1',
      reviewUrl: 'applications/review/other__1',
      targetUrl: 'applications/public/other__1',
    };
    const removal = { ...second, action: CoreResourceAction.DELETE };
    expect(
      await prepareApplicationPublication(
        TOKEN_MOCK,
        { ...publication, resources: [...(publication.resources ?? []), second, removal] },
        clients,
      ),
    ).toEqual({ success: true });
    expect(clients.getAsset).toHaveBeenCalledTimes(2);
    expect(clients.updateAsset).toHaveBeenCalledTimes(2);
    expect(adminConsent.grant).toHaveBeenCalledTimes(2);
    expect(adminConsent.grant).toHaveBeenNthCalledWith(2, TOKEN_MOCK, 'review/other__1', [
      { path: '*', access: [ResourceAccess.Read, ResourceAccess.Write] },
    ]);
  });

  test.each([403, 409])('propagates a consent failure with status %s', async (status) => {
    adminConsent.grant.mockResolvedValueOnce({ success: false, status });

    expect(await prepareApplicationPublication(TOKEN_MOCK, publication, clients)).toMatchObject({
      success: false,
      status,
    });
    expect(clients.updateAsset).toHaveBeenCalledOnce();
  });

  test('stops after a later application grant fails and retries from current copies', async () => {
    const second = {
      action: CoreResourceAction.ADD,
      sourceUrl: 'applications/source/other__1',
      reviewUrl: 'applications/review/other__1',
      targetUrl: 'applications/public/other__1',
    };
    const multiple = { ...publication, resources: [...(publication.resources ?? []), second] };
    adminConsent.grant.mockResolvedValueOnce({ success: true }).mockResolvedValueOnce({ success: false, status: 409 });

    expect(await prepareApplicationPublication(TOKEN_MOCK, multiple, clients)).toMatchObject({
      success: false,
      status: 409,
    });
    vi.mocked(clients.getAsset).mockResolvedValue({
      success: true,
      response: { resource_dependencies: [DEFAULT_STAR_DEPENDENCY] },
    });
    expect(await prepareApplicationPublication(TOKEN_MOCK, multiple, clients)).toEqual({ success: true });
    expect(clients.updateAsset).toHaveBeenCalledTimes(2);
    expect(adminConsent.grant).toHaveBeenCalledTimes(4);
  });

  test('rejects finalized or malformed application publications', async () => {
    expect(
      await prepareApplicationPublication(TOKEN_MOCK, { ...publication, status: 'APPROVED' }, clients),
    ).toMatchObject({ success: false });
    expect(await prepareApplicationPublication(TOKEN_MOCK, { ...publication, resources: [] }, clients)).toMatchObject({
      success: false,
    });
    expect(clients.getAsset).not.toHaveBeenCalled();
  });
});
