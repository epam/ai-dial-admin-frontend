import { describe, expect, test } from 'vitest';
import { TabStatus } from '@epam/ai-dial-ui-kit';

import { FeatureFlags } from '@/src/models/feature-flags';
import { ApplicationRoute } from '@/src/types/routes';
import { EntityViewTab, getTabsForAsset } from '@/src/utils/tabs/utils';

const t = (key: string) => key;

const flags = (overrides: Partial<FeatureFlags> = {}): FeatureFlags => ({
  adminApiEnabled: false,
  dashboardEnabled: false,
  deploymentsEnabled: false,
  evaluationEnabled: false,
  mcpRegistryEnabled: false,
  hfEnabled: false,
  analyticsEnabled: false,
  analyticsSessionsEnabled: false,
  analyticsUsageEnabled: false,
  queryAssistantEnabled: false,
  schedulerEnabled: false,
  analyticsCustomDashboardsEnabled: false,
  analyticsCsvStreamingEnabled: false,
  policyJsonEditorEnabled: false,
  ...overrides,
});

const dashboardFlags = flags({ dashboardEnabled: true, adminApiEnabled: true });

const tabIds = (featureFlags?: FeatureFlags) =>
  getTabsForAsset(t, ApplicationRoute.PlatformModels, featureFlags).map((tab) => tab.id);

describe('Model asset :: detail view tab set', () => {
  test('Should expose exactly Properties, Features, Catalog, Roles and Interceptors in order', () => {
    expect(tabIds()).toEqual([
      EntityViewTab.Properties,
      EntityViewTab.Features,
      EntityViewTab.Catalog,
      EntityViewTab.Roles,
      EntityViewTab.Interceptors,
    ]);
  });

  test('Should append Audit as the last tab when the dashboard feature and admin API are enabled', () => {
    expect(tabIds(dashboardFlags)).toEqual([
      EntityViewTab.Properties,
      EntityViewTab.Features,
      EntityViewTab.Catalog,
      EntityViewTab.Roles,
      EntityViewTab.Interceptors,
      EntityViewTab.Audit,
    ]);
  });

  test('Should insert Eval Trends after Interceptors when evaluation is enabled', () => {
    expect(tabIds(flags({ evaluationEnabled: true }))).toEqual([
      EntityViewTab.Properties,
      EntityViewTab.Features,
      EntityViewTab.Catalog,
      EntityViewTab.Roles,
      EntityViewTab.Interceptors,
      EntityViewTab.EvalTrends,
    ]);
  });

  test('Should place Eval Trends after Audit when evaluation and dashboard audit are enabled', () => {
    expect(tabIds(flags({ evaluationEnabled: true, dashboardEnabled: true, adminApiEnabled: true }))).toEqual([
      EntityViewTab.Properties,
      EntityViewTab.Features,
      EntityViewTab.Catalog,
      EntityViewTab.Roles,
      EntityViewTab.Interceptors,
      EntityViewTab.Audit,
      EntityViewTab.EvalTrends,
    ]);
  });

  test('Should not append Audit when the dashboard feature is enabled but the admin API is not', () => {
    expect(tabIds(flags({ dashboardEnabled: true }))).toEqual([
      EntityViewTab.Properties,
      EntityViewTab.Features,
      EntityViewTab.Catalog,
      EntityViewTab.Roles,
      EntityViewTab.Interceptors,
    ]);
  });

  test.each([EntityViewTab.Audit, EntityViewTab.Parameters, EntityViewTab.AppRoutes, EntityViewTab.Dependencies])(
    'Should not offer the %s tab, which has no Core counterpart for a config resource',
    (tab) => {
      expect(tabIds()).not.toContain(tab);
    },
  );

  test.each([EntityViewTab.Parameters, EntityViewTab.AppRoutes, EntityViewTab.Dependencies])(
    'Should not offer the %s tab with the dashboard feature enabled either',
    (tab) => {
      expect(tabIds(dashboardFlags)).not.toContain(tab);
    },
  );

  test.each([
    ApplicationRoute.PlatformAppRunners,
    ApplicationRoute.PlatformInterceptors,
    ApplicationRoute.PlatformRoutes,
    ApplicationRoute.PlatformKeys,
    ApplicationRoute.PlatformRoles,
  ])('Should leave the %s detail view without an Audit tab when the dashboard feature is enabled', (view) => {
    const siblingTabIds = getTabsForAsset(t, view, dashboardFlags).map((tab) => tab.id);
    expect(siblingTabIds).not.toContain(EntityViewTab.Audit);
    expect(siblingTabIds).toContain(EntityViewTab.Properties);
  });

  test('Should show a warning on the Roles tab when rolesWarning is true', () => {
    const tabs = getTabsForAsset(t, ApplicationRoute.PlatformModels, undefined, true);
    expect(tabs.find((tab) => tab.id === EntityViewTab.Roles)?.status).toBe(TabStatus.Warning);
  });

  test.each([false, undefined])(
    'Should not show a warning on the Roles tab when rolesWarning is %s',
    (rolesWarning) => {
      const tabs = getTabsForAsset(t, ApplicationRoute.PlatformModels, undefined, rolesWarning);
      expect(tabs.find((tab) => tab.id === EntityViewTab.Roles)?.status).toBeUndefined();
    },
  );
});
