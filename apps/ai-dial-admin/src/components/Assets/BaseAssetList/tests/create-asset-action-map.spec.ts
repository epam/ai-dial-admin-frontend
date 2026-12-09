import { describe, expect, test, vi } from 'vitest';

import { createAlias } from '@/src/app/[lang]/assets-aliases/actions';
import { createModel } from '@/src/app/[lang]/platform-models/actions';
import { createRunner } from '@/src/app/[lang]/platform-app-runners/actions';
import { createCatalogSchema } from '@/src/app/[lang]/platform-catalog-schemas/actions';
import { createInterceptor } from '@/src/app/[lang]/platform-interceptors/actions';
import { createTranslator } from '@/src/app/[lang]/platform-translators/actions';
import { createPlugin } from '@/src/app/[lang]/platform-plugins/actions';
import { createRoute } from '@/src/app/[lang]/platform-routes/actions';
import { createRole } from '@/src/app/[lang]/platform-roles/actions';
import { createKey } from '@/src/app/[lang]/platform-keys/actions';
import { createPackage } from '@/src/app/[lang]/platform-inference-packages/actions';
import { createPolicyAssignment } from '@/src/app/[lang]/platform-policy-assignments/actions';
import { ApplicationRoute } from '@/src/types/routes';
import { CreateAssetRoute } from '../types';
import { CreateAssetActionMap } from '../utils';

vi.mock('@/src/app/[lang]/assets-aliases/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/[lang]/assets-aliases/actions')>()),
  createAlias: vi.fn(),
}));
vi.mock('@/src/app/[lang]/platform-models/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/[lang]/platform-models/actions')>()),
  createModel: vi.fn(),
}));
vi.mock('@/src/app/[lang]/platform-app-runners/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/[lang]/platform-app-runners/actions')>()),
  createRunner: vi.fn(),
}));
vi.mock('@/src/app/[lang]/platform-catalog-schemas/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/[lang]/platform-catalog-schemas/actions')>()),
  createCatalogSchema: vi.fn(),
}));
vi.mock('@/src/app/[lang]/platform-interceptors/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/[lang]/platform-interceptors/actions')>()),
  createInterceptor: vi.fn(),
}));
vi.mock('@/src/app/[lang]/platform-translators/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/[lang]/platform-translators/actions')>()),
  createTranslator: vi.fn(),
}));
vi.mock('@/src/app/[lang]/platform-plugins/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/[lang]/platform-plugins/actions')>()),
  createPlugin: vi.fn(),
}));
vi.mock('@/src/app/[lang]/platform-routes/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/[lang]/platform-routes/actions')>()),
  createRoute: vi.fn(),
}));
vi.mock('@/src/app/[lang]/platform-roles/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/[lang]/platform-roles/actions')>()),
  createRole: vi.fn(),
}));
vi.mock('@/src/app/[lang]/platform-keys/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/[lang]/platform-keys/actions')>()),
  createKey: vi.fn(),
}));

vi.mock('@/src/app/[lang]/platform-inference-packages/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/[lang]/platform-inference-packages/actions')>()),
  createPackage: vi.fn(),
}));

vi.mock('@/src/app/[lang]/platform-policy-assignments/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/app/[lang]/platform-policy-assignments/actions')>()),
  createPolicyAssignment: vi.fn(),
}));

describe('CreateAssetActionMap', () => {
  test.each([
    [ApplicationRoute.PlatformModels, createModel, { name: 'model', endpoint: 'https://models.example.com' }],
    [
      ApplicationRoute.PlatformAppRunners,
      createRunner,
      { $id: 'https://schemas.example.com/runner', 'dial:applicationTypeDisplayName': 'Runner' },
    ],
    [
      ApplicationRoute.PlatformCatalogSchemas,
      createCatalogSchema,
      { $id: 'https://schemas.example.com/catalog', 'dial:catalogDisplayName': 'Catalog' },
    ],
    [ApplicationRoute.PlatformInterceptors, createInterceptor, { name: 'interceptor', displayName: 'Interceptor' }],
    [
      ApplicationRoute.PlatformTranslators,
      createTranslator,
      { name: 'translator', baseUrl: 'https://translator.example.com' },
    ],
    [ApplicationRoute.PlatformPlugins, createPlugin, { name: 'plugin', type: 'forward', settings: {} }],
    [ApplicationRoute.PlatformRoutes, createRoute, { name: 'route', paths: ['/v1'] }],
    [ApplicationRoute.PlatformRoles, createRole, { name: 'role', costLimit: { minute: 1 } }],
    [ApplicationRoute.PlatformKeys, createKey, { name: 'key', key: 'secret' }],
    [ApplicationRoute.PlatformInferencePackages, createPackage, { name: 'eng', deployments: ['weak'] }],
  ])('removes transient fields before delegating a %s create', async (view, createAction, content) => {
    vi.mocked(createAction).mockResolvedValue({ success: true });

    await CreateAssetActionMap[view as CreateAssetRoute]({
      ...content,
      folderId: 'platform/',
      _metadata: { folderId: 'platform/', path: 'platform/original' },
    } as never);

    expect(createAction).toHaveBeenCalledWith(content);
  });

  // A policy record is stored under its cost object, so, unlike the flat views, the folder must reach the
  // action, which builds the path from it and drops it from the body.
  test.each([[ApplicationRoute.PlatformPolicyAssignments, createPolicyAssignment]])(
    'passes the cost object folder through to a %s create',
    async (view, createAction) => {
      vi.mocked(createAction).mockResolvedValue({ success: true });
      const asset = { name: 'cap', folderId: 'team-a/' };

      await CreateAssetActionMap[view as CreateAssetRoute](asset as never);

      expect(createAction).toHaveBeenCalledWith(asset);
    },
  );

  // An alias is written to the bucket its `folderId` names, so, unlike the flat views, the folder must reach the
  // action, which builds the path from it and keeps only the fields Core accepts.
  test.each(['platform/', 'public/'])('passes the %s bucket folder through to an alias create', async (folderId) => {
    vi.mocked(createAlias).mockResolvedValue({ success: true });
    const asset = { name: 'assistant', folderId, target: { path: 'models/gpt' } };

    await CreateAssetActionMap[ApplicationRoute.AssetsAliases](asset as never);

    expect(createAlias).toHaveBeenCalledWith(asset);
  });
});
