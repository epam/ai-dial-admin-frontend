import { TabsI18nKey } from '@/src/constants/i18n';
import { FeatureFlags } from '@/src/models/feature-flags';
import { ApplicationRoute } from '@/src/types/routes';
import { TabStatus } from '@epam/ai-dial-ui-kit';
import { describe, expect, test, vi } from 'vitest';

import {
  activitiesTab,
  applicationRunnersTab,
  applicationsTab,
  appRouteTab,
  attachmentsTab,
  auditTab,
  bodyTab,
  catalogTab,
  columnsTab,
  conversationsTab,
  dependenciesTab,
  deploymentsToolsTab,
  entitiesTab,
  evalTrendsTab,
  eventsTab,
  executionLogTab,
  extractionResultTab,
  featuresTab,
  filesTab,
  firewallTab,
  getAdapterTabs,
  getApplicationPublicationTabs,
  getApplicationTabs,
  getAppRouteTabs,
  getAppRunnerTabs,
  getAuditTabs,
  getDeploymentsViewTabs,
  getFilePublicationTabs,
  getFileSelectInputTabs,
  getInterceptorTabs,
  getInterceptorTemplateTabs,
  getKeyTabs,
  getMcpToolSchemaTabs,
  getModelsTabs,
  getPromptPublicationTabs,
  getPublicationTabs,
  getPublicationViewTabs,
  getRoleTabs,
  getRouteTabs,
  getRunTabs,
  getSystemPropertiesTabs,
  sessionsSourceTab,
  enrichmentRoutesTab,
  securedSubjectTab,
  getTabsForAsset,
  getTestSuiteRequestTemplateTabs,
  getTestSuiteTabs,
  getToolsetPublicationTabs,
  getToolsetTabs,
  getUsageLogTabs,
  globalInterceptorsTab,
  headersTab,
  inputSchemaTab,
  installationLogTab,
  interceptorsTab,
  keysTab,
  mcpTab,
  metricsTab,
  modelsTab,
  outputSchemaTab,
  parameterSchemaTab,
  parametersTab,
  permissionsTab,
  promptsTab,
  propertiesTab,
  resourceDependenciesTab,
  publicTab,
  rateLimitScheduleTab,
  spendingLimitsTab,
  relatedContainersTab,
  responseTab,
  resourcesTab,
  rolesTab,
  budgetTab,
  runsTab,
  getSkillPublicationTabs,
  skillTab,
  summaryTab,
  testCasesTab,
  testSuiteMethodTab,
  toolsTab,
  tracesTab,
  trendsTab,
  applicationTab,
  routesTab,
  getTabStatusLabel,
  getTabStatusProps,
  withResourceDependenciesTab,
} from '../utils';
import { EntityViewTab } from '../utils';

import { CONTAINER_STATUS } from '@/src/types/deployments/containers';
import { IMAGE_STATUS } from '@/src/types/deployments/images';

const t = vi.fn((id) => id);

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

describe('Entities :: tabs', () => {
  test('Should return tabs for models', () => {
    const res = getModelsTabs(t, flags({ adminApiEnabled: true }));
    expect(res).toEqual([propertiesTab(t), featuresTab(t), rolesTab(t), interceptorsTab(t), auditTab(t)]);
  });

  test('omits the Audit tab for models when adminApiEnabled is false', () => {
    const res = getModelsTabs(t, flags());
    expect(res).toEqual([propertiesTab(t), featuresTab(t), rolesTab(t), interceptorsTab(t)]);
  });

  test('includes Eval Trends for models when evaluationEnabled is true', () => {
    const res = getModelsTabs(t, flags({ evaluationEnabled: true, adminApiEnabled: true }));
    expect(res).toEqual([
      propertiesTab(t),
      featuresTab(t),
      rolesTab(t),
      interceptorsTab(t),
      auditTab(t),
      evalTrendsTab(t),
    ]);
  });

  test('Should return tabs for application', () => {
    const res = getApplicationTabs(t, flags({ adminApiEnabled: true }));
    expect(res).toEqual([
      propertiesTab(t),
      featuresTab(t),
      parametersTab(t),
      dependenciesTab(t),
      appRouteTab(t),
      rolesTab(t),
      interceptorsTab(t),
      auditTab(t),
    ]);
  });

  test('omits the Audit tab for application when adminApiEnabled is false', () => {
    const res = getApplicationTabs(t, flags());
    expect(res).toEqual([
      propertiesTab(t),
      featuresTab(t),
      parametersTab(t),
      dependenciesTab(t),
      appRouteTab(t),
      rolesTab(t),
      interceptorsTab(t),
    ]);
  });

  test('includes Eval Trends for application when evaluationEnabled is true', () => {
    const res = getApplicationTabs(t, flags({ evaluationEnabled: true, adminApiEnabled: true }));
    expect(res).toEqual([
      propertiesTab(t),
      featuresTab(t),
      parametersTab(t),
      dependenciesTab(t),
      appRouteTab(t),
      rolesTab(t),
      interceptorsTab(t),
      auditTab(t),
      evalTrendsTab(t),
    ]);
  });

  test('Should return tabs for routes', () => {
    const res = getRouteTabs(t, flags({ adminApiEnabled: true }));
    expect(res).toEqual([propertiesTab(t), rolesTab(t), auditTab(t)]);
  });

  test('omits the Audit tab for routes when adminApiEnabled is false', () => {
    const res = getRouteTabs(t, flags());
    expect(res).toEqual([propertiesTab(t), rolesTab(t)]);
  });

  test('returns dashboard and activities tabs if dashboardEnabled and view is Models', () => {
    const tabs = getAuditTabs(t, flags({ dashboardEnabled: true }), ApplicationRoute.Models);
    expect(tabs).toEqual([
      { id: 'Dashboard', label: TabsI18nKey.Dashboard },
      { id: 'Traces', label: TabsI18nKey.Traces },
      { id: 'Conversations', label: TabsI18nKey.Conversations },
      { id: 'Activities', label: TabsI18nKey.Activities },
    ]);
  });

  test('returns dashboard and activities tabs if dashboardEnabled and view is Applications', () => {
    const tabs = getAuditTabs(t, flags({ dashboardEnabled: true }), ApplicationRoute.Applications);
    expect(tabs).toEqual([
      { id: 'Dashboard', label: TabsI18nKey.Dashboard },
      { id: 'Traces', label: TabsI18nKey.Traces },
      { id: 'Conversations', label: TabsI18nKey.Conversations },
      { id: 'Activities', label: TabsI18nKey.Activities },
    ]);
  });

  test("gives an asset application's Audit tab the usage dashboard alone", () => {
    expect(
      getAuditTabs(
        t,
        flags({ dashboardEnabled: true, analyticsUsageEnabled: true }),
        ApplicationRoute.AssetsApplications,
      ),
    ).toEqual([{ id: 'Dashboard', label: TabsI18nKey.Dashboard }]);
  });

  test('returns only activities tab if dashboardEnabled is false', () => {
    const tabs = getAuditTabs(t, flags({ dashboardEnabled: false }), ApplicationRoute.Models);
    expect(tabs).toEqual([{ id: 'Activities', label: TabsI18nKey.Activities }]);
  });

  test('returns only activities tab for other views', () => {
    const tabs = getAuditTabs(t, flags({ dashboardEnabled: true }), ApplicationRoute.Home);
    expect(tabs).toEqual([{ id: 'Activities', label: TabsI18nKey.Activities }]);
  });

  test.each([
    ['AssetsToolsets', ApplicationRoute.AssetsToolsets],
    ['PlatformModels', ApplicationRoute.PlatformModels],
  ])('returns dashboard and traces tabs for %s when only analyticsUsageEnabled is true', (_, view) => {
    expect(getAuditTabs(t, flags({ dashboardEnabled: false, analyticsUsageEnabled: true }), view)).toEqual([
      { id: 'Dashboard', label: TabsI18nKey.Dashboard },
      { id: 'Traces', label: TabsI18nKey.Traces },
    ]);
  });

  test('returns dashboard and traces tabs for AssetsToolsets when dashboardEnabled is true', () => {
    const tabs = getAuditTabs(t, flags({ dashboardEnabled: true }), ApplicationRoute.AssetsToolsets);
    expect(tabs).toEqual([
      { id: 'Dashboard', label: TabsI18nKey.Dashboard },
      { id: 'Traces', label: TabsI18nKey.Traces },
    ]);
  });

  test('returns dashboard, traces and activities tabs for Toolsets when dashboardEnabled is true', () => {
    const tabs = getAuditTabs(t, flags({ dashboardEnabled: true }), ApplicationRoute.Toolsets);
    expect(tabs).toEqual([
      { id: 'Dashboard', label: TabsI18nKey.Dashboard },
      { id: 'Traces', label: TabsI18nKey.Traces },
      { id: 'Activities', label: TabsI18nKey.Activities },
    ]);
  });

  test('returns correct tabs for AssetsApplications', () => {
    expect(getTabsForAsset(t, ApplicationRoute.AssetsApplications)).toEqual([
      propertiesTab(t),
      featuresTab(t),
      parametersTab(t),
      catalogTab(t),
      interceptorsTab(t),
      appRouteTab(t),
    ]);
  });

  test("offers an alias its properties, target and roles, since everything else is its target's", () => {
    expect(getTabsForAsset(t, ApplicationRoute.AssetsAliases).map((tab) => tab.id)).toEqual([
      EntityViewTab.Properties,
      EntityViewTab.Target,
      EntityViewTab.Roles,
    ]);
  });

  test('offers no Dependencies tab on AssetsApplications', () => {
    expect(getTabsForAsset(t, ApplicationRoute.AssetsApplications)).not.toContainEqual(dependenciesTab(t));
  });

  test('builds the Resource Dependencies tab', () => {
    expect(resourceDependenciesTab(t)).toEqual({
      id: EntityViewTab.ResourceDependencies,
      label: TabsI18nKey.ResourceDependencies,
    });
  });

  test('inserts the Resource Dependencies tab before App Routes', () => {
    const tabs = withResourceDependenciesTab(getTabsForAsset(t, ApplicationRoute.AssetsApplications), t);

    expect(tabs.map((tab) => tab.id)).toEqual([
      EntityViewTab.Properties,
      EntityViewTab.Features,
      EntityViewTab.Parameters,
      EntityViewTab.Catalog,
      EntityViewTab.Interceptors,
      EntityViewTab.ResourceDependencies,
      EntityViewTab.AppRoutes,
    ]);
  });

  test('appends the Resource Dependencies tab when there is no App Routes tab', () => {
    expect(withResourceDependenciesTab([propertiesTab(t)], t)).toEqual([propertiesTab(t), resourceDependenciesTab(t)]);
  });

  test('appends Eval Trends for AssetsApplications when evaluationEnabled is true', () => {
    expect(getTabsForAsset(t, ApplicationRoute.AssetsApplications, flags({ evaluationEnabled: true }))).toEqual([
      propertiesTab(t),
      featuresTab(t),
      parametersTab(t),
      catalogTab(t),
      interceptorsTab(t),
      appRouteTab(t),
      evalTrendsTab(t),
    ]);
  });

  test('places Eval Trends after Audit for AssetsApplications when both evaluation and usage audit are enabled', () => {
    expect(
      getTabsForAsset(
        t,
        ApplicationRoute.AssetsApplications,
        flags({ evaluationEnabled: true, analyticsUsageEnabled: true }),
      ),
    ).toEqual([
      propertiesTab(t),
      featuresTab(t),
      parametersTab(t),
      catalogTab(t),
      interceptorsTab(t),
      appRouteTab(t),
      auditTab(t),
      evalTrendsTab(t),
    ]);
  });

  test('offers an asset application the Audit tab only behind the analytics usage flag', () => {
    const tabsWith = (overrides: Partial<FeatureFlags>) =>
      getTabsForAsset(t, ApplicationRoute.AssetsApplications, flags(overrides));

    expect(tabsWith({ analyticsUsageEnabled: true, adminApiEnabled: true }).at(-1)).toEqual(auditTab(t));
    expect(tabsWith({ dashboardEnabled: true, adminApiEnabled: true })).not.toContainEqual(auditTab(t));
  });

  test('returns correct tabs for AssetsToolsets without dashboardEnabled', () => {
    expect(getTabsForAsset(t, ApplicationRoute.AssetsToolsets)).toEqual([propertiesTab(t), toolsTab(t), catalogTab(t)]);
  });

  test('returns correct tabs for AssetsToolsets with dashboardEnabled but without adminApiEnabled', () => {
    expect(getTabsForAsset(t, ApplicationRoute.AssetsToolsets, flags({ dashboardEnabled: true }))).toEqual([
      propertiesTab(t),
      toolsTab(t),
      catalogTab(t),
    ]);
  });

  test('returns correct tabs for AssetsToolsets with dashboardEnabled and adminApiEnabled', () => {
    expect(
      getTabsForAsset(t, ApplicationRoute.AssetsToolsets, flags({ dashboardEnabled: true, adminApiEnabled: true })),
    ).toEqual([propertiesTab(t), toolsTab(t), catalogTab(t), auditTab(t)]);
  });

  test('appends Audit for AssetsToolsets when analyticsUsageEnabled is true without adminApiEnabled', () => {
    expect(getTabsForAsset(t, ApplicationRoute.AssetsToolsets, flags({ analyticsUsageEnabled: true }))).toEqual([
      propertiesTab(t),
      toolsTab(t),
      catalogTab(t),
      auditTab(t),
    ]);
  });

  test('appends Audit for PlatformModels when analyticsUsageEnabled is true without adminApiEnabled', () => {
    expect(getTabsForAsset(t, ApplicationRoute.PlatformModels, flags({ analyticsUsageEnabled: true }))).toEqual([
      propertiesTab(t),
      featuresTab(t),
      catalogTab(t),
      rolesTab(t),
      interceptorsTab(t),
      auditTab(t),
    ]);
  });

  test('returns only Dashboard and Traces tabs for PlatformModels when dashboardEnabled is true', () => {
    const tabs = getAuditTabs(t, flags({ dashboardEnabled: true }), ApplicationRoute.PlatformModels);
    expect(tabs).toEqual([
      { id: 'Dashboard', label: TabsI18nKey.Dashboard },
      { id: 'Traces', label: TabsI18nKey.Traces },
    ]);
    expect(tabs).not.toContainEqual(activitiesTab(t));
    expect(tabs).not.toContainEqual(conversationsTab(t));
  });

  test('returns five tabs without Audit for PlatformModels without dashboardEnabled', () => {
    expect(getTabsForAsset(t, ApplicationRoute.PlatformModels)).toEqual([
      propertiesTab(t),
      featuresTab(t),
      catalogTab(t),
      rolesTab(t),
      interceptorsTab(t),
    ]);
  });

  test('returns Properties, Features, Resource Dependencies, Catalog, Roles for PlatformRouters, with no Interceptors or Audit', () => {
    expect(
      getTabsForAsset(t, ApplicationRoute.PlatformRouters, flags({ dashboardEnabled: true, adminApiEnabled: true })),
    ).toEqual([propertiesTab(t), featuresTab(t), resourceDependenciesTab(t), catalogTab(t), rolesTab(t)]);
  });

  test('inserts Parameters after Features for PlatformRouters that have a schema', () => {
    expect(getTabsForAsset(t, ApplicationRoute.PlatformRouters, undefined, undefined, true)).toEqual([
      propertiesTab(t),
      featuresTab(t),
      parametersTab(t),
      resourceDependenciesTab(t),
      catalogTab(t),
      rolesTab(t),
    ]);
  });

  test('threads rolesWarning into the Roles tab for PlatformRouters', () => {
    expect(getTabsForAsset(t, ApplicationRoute.PlatformRouters, undefined, true)).toContainEqual(rolesTab(t, true));
  });

  test('omits Audit for PlatformModels with dashboardEnabled but without adminApiEnabled', () => {
    const tabs = getTabsForAsset(t, ApplicationRoute.PlatformModels, flags({ dashboardEnabled: true }));
    expect(tabs).toEqual([propertiesTab(t), featuresTab(t), catalogTab(t), rolesTab(t), interceptorsTab(t)]);
  });

  test('appends Audit as the last tab for PlatformModels with dashboardEnabled and adminApiEnabled', () => {
    const tabs = getTabsForAsset(
      t,
      ApplicationRoute.PlatformModels,
      flags({ dashboardEnabled: true, adminApiEnabled: true }),
    );
    expect(tabs).toEqual([
      propertiesTab(t),
      featuresTab(t),
      catalogTab(t),
      rolesTab(t),
      interceptorsTab(t),
      auditTab(t),
    ]);
  });

  test('includes Eval Trends for PlatformModels when evaluationEnabled is true', () => {
    expect(getTabsForAsset(t, ApplicationRoute.PlatformModels, flags({ evaluationEnabled: true }))).toEqual([
      propertiesTab(t),
      featuresTab(t),
      catalogTab(t),
      rolesTab(t),
      interceptorsTab(t),
      evalTrendsTab(t),
    ]);
  });

  test('places Eval Trends after Audit for PlatformModels when both evaluation and audit are enabled', () => {
    const tabs = getTabsForAsset(
      t,
      ApplicationRoute.PlatformModels,
      flags({ evaluationEnabled: true, dashboardEnabled: true, adminApiEnabled: true }),
    );
    expect(tabs).toEqual([
      propertiesTab(t),
      featuresTab(t),
      catalogTab(t),
      rolesTab(t),
      interceptorsTab(t),
      auditTab(t),
      evalTrendsTab(t),
    ]);
  });

  test('returns correct tabs for toolset', () => {
    const tabs = getTabsForAsset(t, ApplicationRoute.ActivityAudit);
    expect(tabs).toEqual([propertiesTab(t)]);
  });

  test('returns Properties and Skill tabs for AssetsSkills', () => {
    expect(getTabsForAsset(t, ApplicationRoute.Skills)).toEqual([propertiesTab(t), skillTab(t)]);
  });

  test('returns Properties and Configuration tabs for AssetsInterceptors', () => {
    expect(getTabsForAsset(t, ApplicationRoute.PlatformInterceptors)).toEqual([
      propertiesTab(t),
      parameterSchemaTab(t),
      catalogTab(t),
    ]);
  });

  test('returns Properties and Roles for AssetsRoutes — Route has no features or configuration endpoint, but is a RoleBasedEntity', () => {
    expect(getTabsForAsset(t, ApplicationRoute.PlatformRoutes)).toEqual([propertiesTab(t), rolesTab(t)]);
  });

  test('returns Properties and Entities for PlatformRoles', () => {
    expect(getTabsForAsset(t, ApplicationRoute.PlatformRoles)).toEqual([propertiesTab(t), entitiesTab(t)]);
  });

  test('threads rolesWarning into the Roles tab for PlatformRoutes', () => {
    expect(getTabsForAsset(t, ApplicationRoute.PlatformRoutes, undefined, true)).toEqual([
      propertiesTab(t),
      rolesTab(t, true),
    ]);
  });

  test('threads rolesWarning into the Roles tab for PlatformModels', () => {
    expect(getTabsForAsset(t, ApplicationRoute.PlatformModels, undefined, true)).toEqual([
      propertiesTab(t),
      featuresTab(t),
      catalogTab(t),
      rolesTab(t, true),
      interceptorsTab(t),
    ]);
  });

  test.each([
    ['PlatformModels', ApplicationRoute.PlatformModels],
    ['PlatformInterceptors', ApplicationRoute.PlatformInterceptors],
    ['AssetsApplications', ApplicationRoute.AssetsApplications],
    ['AssetsToolsets', ApplicationRoute.AssetsToolsets],
  ])('offers the Catalog tab on %s, the four deployment types Core carries catalog fields on', (_label, view) => {
    expect(getTabsForAsset(t, view)).toContainEqual(catalogTab(t));
  });

  test.each([
    ['PlatformAppRunners', ApplicationRoute.PlatformAppRunners],
    ['PlatformCatalogSchemas', ApplicationRoute.PlatformCatalogSchemas],
    ['PlatformRoutes', ApplicationRoute.PlatformRoutes],
    ['PlatformKeys', ApplicationRoute.PlatformKeys],
    ['Skills', ApplicationRoute.Skills],
  ])('offers no Catalog tab on %s, which is not a catalog-bearing deployment', (_label, view) => {
    expect(getTabsForAsset(t, view)).not.toContainEqual(catalogTab(t));
  });

  test('budgetTab is labelled Budget and carries no status', () => {
    expect(budgetTab(t)).toEqual({
      id: EntityViewTab.Budget,
      label: TabsI18nKey.Budget,
      status: undefined,
      statusLabel: undefined,
    });
  });

  test('offers Properties, Roles and Budget tabs for a platform key', () => {
    expect(getTabsForAsset(t, ApplicationRoute.PlatformKeys)).toEqual([propertiesTab(t), rolesTab(t), budgetTab(t)]);
  });

  test('returns correct tabs for key', () => {
    expect(getKeyTabs(t, flags({ adminApiEnabled: true }))).toEqual([propertiesTab(t), rolesTab(t), auditTab(t)]);
  });

  test('omits the Audit tab for key when adminApiEnabled is false', () => {
    expect(getKeyTabs(t, flags())).toEqual([propertiesTab(t), rolesTab(t)]);
  });

  test('returns correct tabs for publication', () => {
    expect(getPublicationTabs(t)).toEqual([propertiesTab(t), parametersTab(t), filesTab(t)]);
  });

  test('returns correct tabs for routes', () => {
    expect(getAppRouteTabs(t)).toEqual([propertiesTab(t), attachmentsTab(t), rolesTab(t)]);
  });

  test('returns correct tabs for roles', () => {
    expect(getRoleTabs(t, flags({ adminApiEnabled: true }))).toEqual([
      propertiesTab(t),
      entitiesTab(t),
      keysTab(t),
      auditTab(t),
    ]);
  });

  test('omits the Audit tab for roles when adminApiEnabled is false', () => {
    expect(getRoleTabs(t, flags())).toEqual([propertiesTab(t), entitiesTab(t), keysTab(t)]);
  });

  test('returns correct tabs for usage log', () => {
    expect(getUsageLogTabs(t)).toEqual([tracesTab(t), conversationsTab(t), mcpTab(t), routesTab(t)]);
  });

  test('returns correct tabs for interceptor template', () => {
    expect(getInterceptorTemplateTabs(t, flags({ adminApiEnabled: true }))).toEqual([
      propertiesTab(t),
      interceptorsTab(t),
      auditTab(t),
    ]);
  });

  test('omits the Audit tab for interceptor template when adminApiEnabled is false', () => {
    expect(getInterceptorTemplateTabs(t, flags())).toEqual([propertiesTab(t), interceptorsTab(t)]);
  });

  test('returns correct tabs for toolsets', () => {
    expect(getToolsetTabs(t, flags({ adminApiEnabled: true }))).toEqual([
      propertiesTab(t),
      toolsTab(t),
      rolesTab(t),
      auditTab(t),
    ]);
  });

  test('omits the Audit tab for toolsets when adminApiEnabled is false', () => {
    expect(getToolsetTabs(t, flags())).toEqual([propertiesTab(t), toolsTab(t), rolesTab(t)]);
  });

  test('returns correct tabs for adapter', () => {
    expect(getAdapterTabs(t, flags({ adminApiEnabled: true }))).toEqual([propertiesTab(t), modelsTab(t), auditTab(t)]);
  });

  test('omits the Audit tab for adapter when adminApiEnabled is false', () => {
    expect(getAdapterTabs(t, flags())).toEqual([propertiesTab(t), modelsTab(t)]);
  });

  test('returns correct tabs for app runner', () => {
    expect(getAppRunnerTabs(t, flags({ adminApiEnabled: true }))).toEqual([
      propertiesTab(t),
      featuresTab(t),
      parametersTab(t),
      interceptorsTab(t),
      applicationsTab(t),
      appRouteTab(t),
      auditTab(t),
    ]);
  });

  test('omits the Audit tab for app runner when adminApiEnabled is false', () => {
    expect(getAppRunnerTabs(t, flags())).toEqual([
      propertiesTab(t),
      featuresTab(t),
      parametersTab(t),
      interceptorsTab(t),
      applicationsTab(t),
      appRouteTab(t),
    ]);
  });

  test('returns correct tabs for system properties', () => {
    expect(getSystemPropertiesTabs(t)).toEqual([
      globalInterceptorsTab(t),
      rateLimitScheduleTab(t),
      spendingLimitsTab(t),
    ]);
  });

  test('adds the sessions source, enrichment routes and secured subjects tabs to system properties when analytics is enabled', () => {
    expect(getSystemPropertiesTabs(t, true)).toEqual([
      globalInterceptorsTab(t),
      rateLimitScheduleTab(t),
      spendingLimitsTab(t),
      sessionsSourceTab(t),
      enrichmentRoutesTab(t),
      securedSubjectTab(t),
    ]);
  });

  test('returns correct tabs for interceptor', () => {
    expect(getInterceptorTabs(t, flags({ adminApiEnabled: true }))).toEqual([
      propertiesTab(t),
      parameterSchemaTab(t),
      entitiesTab(t),
      applicationRunnersTab(t),
      auditTab(t),
    ]);
  });

  test('omits the Audit tab for interceptor when adminApiEnabled is false', () => {
    expect(getInterceptorTabs(t, flags())).toEqual([
      propertiesTab(t),
      parameterSchemaTab(t),
      entitiesTab(t),
      applicationRunnersTab(t),
    ]);
  });

  test('returns correct tabs for deployment images', () => {
    const status = IMAGE_STATUS.BUILT;

    expect(
      getDeploymentsViewTabs(ApplicationRoute.Images, t, status, [], undefined, flags({ adminApiEnabled: true })),
    ).toEqual([
      propertiesTab(t),
      firewallTab(t, false),
      relatedContainersTab(t, status),
      installationLogTab(t, status),
      auditTab(t),
    ]);
  });

  test('omits the Audit tab for deployment images when adminApiEnabled is false', () => {
    const status = IMAGE_STATUS.BUILT;

    expect(getDeploymentsViewTabs(ApplicationRoute.Images, t, status, [])).toEqual([
      propertiesTab(t),
      firewallTab(t, false),
      relatedContainersTab(t, status),
      installationLogTab(t, status),
    ]);
  });

  test('returns correct tabs for deployment mcp containers', () => {
    const status = CONTAINER_STATUS.RUNNING;

    expect(
      getDeploymentsViewTabs(
        ApplicationRoute.McpContainers,
        t,
        status,
        ['*'],
        undefined,
        flags({ adminApiEnabled: true }),
      ),
    ).toEqual([
      propertiesTab(t),
      firewallTab(t, true),
      deploymentsToolsTab(t, status),
      resourcesTab(t, status),
      promptsTab(t, status),
      metricsTab(t, status),
      executionLogTab(t),
      eventsTab(t),
      auditTab(t),
    ]);
  });

  test('omits the Audit tab for deployment mcp containers when adminApiEnabled is false', () => {
    const status = CONTAINER_STATUS.RUNNING;

    expect(getDeploymentsViewTabs(ApplicationRoute.McpContainers, t, status, ['*'])).toEqual([
      propertiesTab(t),
      firewallTab(t, true),
      deploymentsToolsTab(t, status),
      resourcesTab(t, status),
      promptsTab(t, status),
      metricsTab(t, status),
      executionLogTab(t),
      eventsTab(t),
    ]);
  });

  test('does not include a metrics tab for deployment images', () => {
    const tabs = getDeploymentsViewTabs(ApplicationRoute.Images, t, IMAGE_STATUS.BUILT, []);
    expect(tabs).not.toContainEqual(metricsTab(t, undefined));
  });

  test('returns correct tabs for test suite', () => {
    expect(getTestSuiteTabs(t)).toEqual([
      propertiesTab(t),
      testCasesTab(t),
      testSuiteMethodTab(t),
      metricsTab(t),
      runsTab(t),
      trendsTab(t),
    ]);
  });

  test('appends the schedule tab for a test suite when the scheduler is enabled', () => {
    expect(getTestSuiteTabs(t, flags({ schedulerEnabled: true })).map((tab) => tab.id)).toEqual([
      EntityViewTab.Properties,
      EntityViewTab.TestCases,
      EntityViewTab.TestSuiteMethod,
      EntityViewTab.Metrics,
      EntityViewTab.Runs,
      EntityViewTab.Trends,
      EntityViewTab.Schedule,
    ]);
  });

  test('omits the schedule tab for a test suite when the scheduler is disabled', () => {
    expect(getTestSuiteTabs(t, flags({ schedulerEnabled: false })).map((tab) => tab.id)).not.toContain(
      EntityViewTab.Schedule,
    );
  });

  test('returns correct tabs for run', () => {
    expect(getRunTabs(t)).toEqual([summaryTab(t), extractionResultTab(t)]);
  });

  test('returns correct trends tab', () => {
    expect(trendsTab(t)).toEqual({ id: 'Trends', label: TabsI18nKey.Trends });
  });

  test('returns correct response tab', () => {
    expect(responseTab(t)).toEqual({ id: 'Response', label: TabsI18nKey.Response });
  });

  test('returns disabled tabs when statuses are not ready', () => {
    expect(installationLogTab(t, IMAGE_STATUS.NOT_BUILT)).toEqual({
      id: 'Installation log',
      label: TabsI18nKey.InstallationLog,
      disabled: true,
    });

    expect(relatedContainersTab(t, IMAGE_STATUS.NOT_BUILT)).toEqual({
      id: 'Related Containers',
      label: TabsI18nKey.RelatedContainers,
      disabled: true,
    });

    expect(deploymentsToolsTab(t, CONTAINER_STATUS.STOPPED)).toEqual({
      id: 'Tools',
      label: TabsI18nKey.Tools,
      disabled: true,
    });

    expect(resourcesTab(t, CONTAINER_STATUS.STOPPED)).toEqual({
      id: 'Resources',
      label: TabsI18nKey.Resources,
      disabled: true,
    });

    expect(promptsTab(t, CONTAINER_STATUS.STOPPED)).toEqual({
      id: 'Prompts',
      label: TabsI18nKey.Prompts,
      disabled: true,
    });

    expect(metricsTab(t, CONTAINER_STATUS.STOPPED)).toEqual({
      id: 'Metrics',
      label: TabsI18nKey.Metrics,
      disabled: true,
    });
  });

  test('returns correct tabs for model containers', () => {
    const status = CONTAINER_STATUS.RUNNING;

    expect(
      getDeploymentsViewTabs(
        ApplicationRoute.ModelServings,
        t,
        status,
        [],
        undefined,
        flags({ adminApiEnabled: true }),
      ),
    ).toEqual([
      propertiesTab(t),
      firewallTab(t, false),
      metricsTab(t, status),
      executionLogTab(t),
      eventsTab(t),
      auditTab(t),
    ]);
  });

  test('omits the Audit tab for model containers when adminApiEnabled is false', () => {
    const status = CONTAINER_STATUS.RUNNING;

    expect(getDeploymentsViewTabs(ApplicationRoute.ModelServings, t, status, [])).toEqual([
      propertiesTab(t),
      firewallTab(t, false),
      metricsTab(t, status),
      executionLogTab(t),
      eventsTab(t),
    ]);
  });

  test('appends audit tab and includes metrics tab for adapter / application / interceptor container routes', () => {
    const status = CONTAINER_STATUS.RUNNING;
    const routes = [
      ApplicationRoute.AdapterContainers,
      ApplicationRoute.ApplicationContainers,
      ApplicationRoute.InterceptorContainers,
    ];

    for (const route of routes) {
      const tabs = getDeploymentsViewTabs(route, t, status, [], undefined, flags({ adminApiEnabled: true }));
      expect(tabs[tabs.length - 1]).toEqual(auditTab(t));
      expect(tabs).toContainEqual(metricsTab(t, status));
    }
  });

  test('omits the Audit tab for adapter / application / interceptor container routes when adminApiEnabled is false', () => {
    const status = CONTAINER_STATUS.RUNNING;
    const routes = [
      ApplicationRoute.AdapterContainers,
      ApplicationRoute.ApplicationContainers,
      ApplicationRoute.InterceptorContainers,
    ];

    for (const route of routes) {
      const tabs = getDeploymentsViewTabs(route, t, status, []);
      expect(tabs).not.toContainEqual(auditTab(t));
    }
  });

  test('returns correct tabs for test suite request template', () => {
    expect(getTestSuiteRequestTemplateTabs(t)).toEqual([bodyTab(t), parametersTab(t), headersTab(t)]);
  });

  test('returns correct tabs for file publication', () => {
    expect(getFilePublicationTabs(t)).toEqual([propertiesTab(t), permissionsTab(t)]);
  });

  test('returns correct tabs for prompt publication', () => {
    expect(getPromptPublicationTabs(t)).toEqual([propertiesTab(t), permissionsTab(t)]);
  });

  test('returns correct tabs for application publication', () => {
    expect(getApplicationPublicationTabs(t)).toEqual([
      propertiesTab(t),
      parametersTab(t),
      resourceDependenciesTab(t),
      permissionsTab(t),
      filesTab(t),
    ]);
  });

  test('returns correct tabs for toolset publication', () => {
    expect(getToolsetPublicationTabs(t)).toEqual([propertiesTab(t), toolsTab(t), permissionsTab(t)]);
  });

  test('returns Properties, Skill, and Permissions tabs for skill publication', () => {
    expect(getSkillPublicationTabs(t)).toEqual([propertiesTab(t), skillTab(t), permissionsTab(t)]);
  });

  test('returns correct tabs for publication view routes and default', () => {
    expect(getPublicationViewTabs(t, ApplicationRoute.FilePublications)).toEqual([propertiesTab(t), permissionsTab(t)]);
    expect(getPublicationViewTabs(t, ApplicationRoute.PromptPublications)).toEqual([
      propertiesTab(t),
      permissionsTab(t),
    ]);
    expect(getPublicationViewTabs(t, ApplicationRoute.ApplicationPublications)).toEqual([
      propertiesTab(t),
      parametersTab(t),
      resourceDependenciesTab(t),
      permissionsTab(t),
      filesTab(t),
    ]);
    expect(getPublicationViewTabs(t, ApplicationRoute.ToolsetPublications)).toEqual([
      propertiesTab(t),
      toolsTab(t),
      permissionsTab(t),
    ]);
    expect(getPublicationViewTabs(t, ApplicationRoute.Home)).toEqual([]);
  });

  test('only application publications carry the Resource Dependencies tab', () => {
    const ids = (view: ApplicationRoute) => getPublicationViewTabs(t, view).map((tab) => tab.id);

    expect(ids(ApplicationRoute.ApplicationPublications)).toContain(EntityViewTab.ResourceDependencies);
    [
      ApplicationRoute.FilePublications,
      ApplicationRoute.PromptPublications,
      ApplicationRoute.ToolsetPublications,
      ApplicationRoute.ConversationPublications,
      ApplicationRoute.SkillPublications,
      ApplicationRoute.ProjectPublications,
    ].forEach((view) => expect(ids(view)).not.toContain(EntityViewTab.ResourceDependencies));
  });

  test('returns correct file select input tabs', () => {
    expect(getFileSelectInputTabs(t)).toEqual([publicTab(t), applicationTab(t)]);
  });
});

describe('tab status', () => {
  test.each([
    [TabStatus.Error, TabsI18nKey.StatusError],
    [TabStatus.Warning, TabsI18nKey.StatusWarning],
  ])('returns the translated label for %s', (status, key) => {
    expect(getTabStatusLabel(status, t)).toBe(key);
  });

  test('getTabStatusProps sets status and statusLabel together', () => {
    expect(getTabStatusProps(t, TabStatus.Error)).toEqual({
      status: TabStatus.Error,
      statusLabel: TabsI18nKey.StatusError,
    });
  });

  test('getTabStatusProps clears both fields without a status', () => {
    expect(getTabStatusProps(t)).toEqual({ status: undefined, statusLabel: undefined });
  });

  test('propertiesTab and rolesTab carry a warning status only when asked', () => {
    expect(propertiesTab(t, true)).toMatchObject({ status: TabStatus.Warning, statusLabel: TabsI18nKey.StatusWarning });
    expect(rolesTab(t, true).status).toBe(TabStatus.Warning);
    expect(propertiesTab(t).status).toBeUndefined();
    expect(firewallTab(t, true).status).toBe(TabStatus.Warning);
    expect(firewallTab(t, false).status).toBeUndefined();
  });
});
