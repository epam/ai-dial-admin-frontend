import { ApplicationRoute } from '@/src/types/routes';
import { MenuI18nKey } from '@/src/constants/i18n';
import { BreadcrumbConfig } from '@/src/components/Breadcrumbs/models';

const auditSubIdBreadcrumb = (name: string, i18nKey: MenuI18nKey): BreadcrumbConfig => ({
  segments: [{ name, i18nKey }, { name: 'Id' }, { name: 'Audit Id', href: false }],
});

export const breadcrumbConfig: Partial<Record<ApplicationRoute, BreadcrumbConfig | null>> = {
  [ApplicationRoute.Home]: {
    segments: [{ name: 'Home', i18nKey: MenuI18nKey.Home }],
  },
  [ApplicationRoute.Models]: auditSubIdBreadcrumb('Models', MenuI18nKey.Models),
  [ApplicationRoute.Applications]: auditSubIdBreadcrumb('Application', MenuI18nKey.Applications),
  [ApplicationRoute.Adapters]: auditSubIdBreadcrumb('Adapters', MenuI18nKey.Adapters),
  [ApplicationRoute.Interceptors]: auditSubIdBreadcrumb('Interceptors', MenuI18nKey.Interceptors),
  [ApplicationRoute.Roles]: auditSubIdBreadcrumb('Roles', MenuI18nKey.Roles),
  [ApplicationRoute.Keys]: auditSubIdBreadcrumb('Keys', MenuI18nKey.Keys),
  [ApplicationRoute.Prompts]: {
    segments: [
      { name: 'Prompts', i18nKey: MenuI18nKey.Prompts, shouldEnrichWithFolderBreadcrumbs: true },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.Files]: {
    segments: [
      { name: 'Files', i18nKey: MenuI18nKey.Files, shouldEnrichWithFolderBreadcrumbs: true },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.AssetsApplications]: {
    segments: [
      { name: 'AssetsApplications', i18nKey: MenuI18nKey.Applications, shouldEnrichWithFolderBreadcrumbs: true },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.AssetsToolsets]: {
    segments: [
      { name: 'AssetsToolsets', i18nKey: MenuI18nKey.Toolsets, shouldEnrichWithFolderBreadcrumbs: true },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.Skills]: {
    segments: [
      { name: 'Skills', i18nKey: MenuI18nKey.Skills, shouldEnrichWithFolderBreadcrumbs: true },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.Projects]: {
    segments: [
      { name: 'Projects', i18nKey: MenuI18nKey.Projects, shouldEnrichWithFolderBreadcrumbs: true },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.PlatformModels]: {
    segments: [
      { name: 'PlatformModels', i18nKey: MenuI18nKey.Models },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.PlatformAppRunners]: {
    segments: [
      { name: 'PlatformAppRunners', i18nKey: MenuI18nKey.PlatformAppRunners },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.PlatformCatalogSchemas]: {
    segments: [
      { name: 'PlatformCatalogSchemas', i18nKey: MenuI18nKey.PlatformCatalogSchemas },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.PlatformInterceptors]: {
    segments: [
      { name: 'PlatformInterceptors', i18nKey: MenuI18nKey.PlatformInterceptors },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.PlatformRouters]: {
    segments: [
      { name: 'PlatformRouters', i18nKey: MenuI18nKey.PlatformRouters },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.PlatformTranslators]: {
    segments: [
      { name: 'PlatformTranslators', i18nKey: MenuI18nKey.PlatformTranslators },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.PlatformPlugins]: {
    segments: [
      { name: 'PlatformPlugins', i18nKey: MenuI18nKey.PlatformPlugins },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  // Flat in both buckets, so unlike Applications and Toolsets there is no folder trail to enrich it with.
  [ApplicationRoute.AssetsAliases]: {
    segments: [
      { name: 'AssetsAliases', i18nKey: MenuI18nKey.PlatformAliases },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.PlatformRoutes]: {
    segments: [
      { name: 'PlatformRoutes', i18nKey: MenuI18nKey.PlatformRoutes },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.PlatformPolicyAssignments]: {
    segments: [
      { name: 'PlatformPolicyAssignments', i18nKey: MenuI18nKey.PlatformPolicyAssignments },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.PlatformInferencePackages]: {
    segments: [
      { name: 'PlatformInferencePackages', i18nKey: MenuI18nKey.PlatformInferencePackages },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.PlatformRoles]: {
    segments: [
      { name: 'PlatformRoles', i18nKey: MenuI18nKey.PlatformRoles },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.PlatformKeys]: {
    segments: [
      { name: 'PlatformKeys', i18nKey: MenuI18nKey.PlatformKeys },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.Conversations]: {
    segments: [
      { name: 'Conversations', i18nKey: MenuI18nKey.Conversations, shouldEnrichWithFolderBreadcrumbs: true },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.FoldersStorage]: {
    segments: [
      { name: 'FoldersStorage', i18nKey: MenuI18nKey.FoldersStorage },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.Publications]: {
    segments: [
      { name: 'Approvals', i18nKey: MenuI18nKey.Approvals },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.Routes]: auditSubIdBreadcrumb('Routes', MenuI18nKey.Routes),
  [ApplicationRoute.Toolsets]: auditSubIdBreadcrumb('Toolsets', MenuI18nKey.Toolsets),
  [ApplicationRoute.Dashboard]: {
    segments: [
      { name: 'Dashboard', i18nKey: MenuI18nKey.Dashboard },
      { name: 'Id', href: false },
    ],
  },
  [ApplicationRoute.ImportConfig]: {
    segments: [{ name: 'Import Config', i18nKey: MenuI18nKey.ImportConfig }],
  },
  [ApplicationRoute.ExportConfig]: {
    segments: [{ name: 'Export Config', i18nKey: MenuI18nKey.ExportConfig }],
  },
  [ApplicationRoute.SystemProperties]: {
    segments: [{ name: 'System Properties', i18nKey: MenuI18nKey.SystemProperties }],
  },
  [ApplicationRoute.UsageLog]: {
    segments: [{ name: 'Usage Log', i18nKey: MenuI18nKey.UsageLog }],
  },
  [ApplicationRoute.ActivityAudit]: {
    segments: [
      { name: 'Activity Audit', i18nKey: MenuI18nKey.ActivityAudit, isAdminApiOnly: true },
      {
        name: 'Id',
        href: false,
      },
    ],
  },
  [ApplicationRoute.ApplicationRunners]: auditSubIdBreadcrumb('ApplicationRunners', MenuI18nKey.ApplicationRunners),
  [ApplicationRoute.InterceptorTemplates]: auditSubIdBreadcrumb(
    'InterceptorTemplates',
    MenuI18nKey.InterceptorTemplates,
  ),
  [ApplicationRoute.Containers]: auditSubIdBreadcrumb('Containers', MenuI18nKey.Containers),
  [ApplicationRoute.InterceptorContainers]: auditSubIdBreadcrumb(
    'InterceptorContainers',
    MenuI18nKey.InterceptorContainers,
  ),
  [ApplicationRoute.ModelServings]: auditSubIdBreadcrumb('ModelServings', MenuI18nKey.ModelServings),
  [ApplicationRoute.McpContainers]: auditSubIdBreadcrumb('McpContainers', MenuI18nKey.McpContainers),
  [ApplicationRoute.AdapterContainers]: auditSubIdBreadcrumb('AdapterContainers', MenuI18nKey.AdapterContainers),
  [ApplicationRoute.ApplicationContainers]: auditSubIdBreadcrumb(
    'ApplicationContainers',
    MenuI18nKey.ApplicationContainers,
  ),
  [ApplicationRoute.Images]: auditSubIdBreadcrumb('Images', MenuI18nKey.Images),
  [ApplicationRoute.Datasets]: {
    segments: [
      {
        name: 'Datasets',
        i18nKey: MenuI18nKey.Datasets,
      },
      { name: 'Id', href: false },
    ],
  },
  [ApplicationRoute.AnalyticsPipelines]: {
    segments: [
      {
        name: 'Pipelines',
        i18nKey: MenuI18nKey.Pipelines,
      },
      { name: 'Id', href: false },
    ],
  },
  [ApplicationRoute.AnalyticsQueries]: {
    segments: [
      {
        name: 'Queries',
        i18nKey: MenuI18nKey.Queries,
      },
      { name: 'Id', href: false, isHidden: true },
    ],
  },
  [ApplicationRoute.AnalyticsTables]: {
    segments: [
      {
        name: 'Tables',
        i18nKey: MenuI18nKey.Tables,
      },
      { name: 'Id', href: false },
    ],
  },
  [ApplicationRoute.SessionsTrace]: {
    segments: [
      {
        name: 'Sessions',
        i18nKey: MenuI18nKey.AnalyticsSessions,
      },
      { name: 'Id', href: false },
    ],
  },
  [ApplicationRoute.TestSuites]: {
    segments: [
      {
        name: 'TestSuites',
        i18nKey: MenuI18nKey.TestSuites,
      },
      { name: 'Id', href: false },
    ],
  },
  [ApplicationRoute.Runs]: {
    segments: [
      {
        name: 'Runs',
        i18nKey: MenuI18nKey.Runs,
      },
      { name: 'Id', href: false },
    ],
  },
  [ApplicationRoute.Metrics]: {
    segments: [
      {
        name: 'Metrics',
        i18nKey: MenuI18nKey.Metrics,
      },
      { name: 'Id', href: false },
    ],
  },
  [ApplicationRoute.SystemHealth]: {
    segments: [{ name: 'SystemHealth', i18nKey: MenuI18nKey.SystemHealth }],
  },
};
