import { describe, expect, test, vi } from 'vitest';

import { Token } from '@/src/models/auth';
import { PublicationStatus } from '@/src/models/dial/publications';
import { CoreResourceAction, CoreResourceType, ListedPublication } from '@/src/server/publications/models';
import { ResourceType } from '@/src/types/resource-type';
import { resolvePublication } from '../resolve';
import { EnrichmentClients } from '../types';

const TOKEN = {} as Token;

const makeClients = (getAsset: EnrichmentClients['getAsset']): EnrichmentClients => ({
  getAsset,
  updateAsset: vi.fn(),
  getBucket: vi.fn(),
  getFileMetadata: vi.fn(),
  uploadFile: vi.fn(),
  getSkillMetadata: vi.fn(),
  getProjectMetadata: vi.fn(),
});

const makePublication = (status: PublicationStatus): ListedPublication =>
  ({
    url: 'publications/public/1',
    status,
    resourceTypes: [CoreResourceType.APPLICATION],
    resources: [
      {
        action: CoreResourceAction.ADD,
        sourceUrl: 'applications/author%20bucket/src/My%20app__1.0',
        reviewUrl: 'applications/review-bucket/My%20app__1.0',
        targetUrl: 'applications/public/team/My%20app__1.0',
      },
    ],
  }) as unknown as ListedPublication;

describe('Server :: Publications :: resolvePublication — application asset path', () => {
  test.each([
    [PublicationStatus.PENDING, 'review-bucket/My app__1.0'],
    [PublicationStatus.APPROVED, 'public/team/My app__1.0'],
    [PublicationStatus.REJECTED, 'author bucket/src/My app__1.0'],
  ])('a %s publication shows and addresses the matching copy', async (status, expectedPath) => {
    // A pending publication only loads when its target does not exist yet.
    const getAsset = vi
      .fn()
      .mockImplementation(async (_token, path: string) =>
        status === PublicationStatus.PENDING && path.startsWith('public/')
          ? { success: false }
          : { success: true, response: { name: 'My app' } },
      );

    const publication = await resolvePublication(makePublication(status), TOKEN, makeClients(getAsset));

    const [wrapper] = (publication as unknown as { applicationResources: { assetPath?: string }[] })
      .applicationResources;
    expect(wrapper.assetPath).toBe(expectedPath);
    expect(getAsset).toHaveBeenCalledWith(TOKEN, expectedPath, ResourceType.APPLICATION, expect.anything());
  });
});
