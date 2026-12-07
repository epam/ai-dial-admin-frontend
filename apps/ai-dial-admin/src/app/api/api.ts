import { AnalyticsDataApi } from '@/src/server/analytics/analytics-data-api';
import { AnalyticsRunnerApi } from '@/src/server/analytics/analytics-runner-api';
import { AnalyticsAuditApi } from '@/src/server/analytics/audit-api';
import { DashboardsApi } from '@/src/server/analytics/dashboards-api';
import { EnrichmentRoutesApi } from '@/src/server/analytics/enrichment-routes-api';
import { SessionsSourceApi } from '@/src/server/analytics/sessions-source-api';
import { stripAssetIdentityFields, stripMetadata } from '@/src/server/assets/exim';
import { AppRunnerSchemaApi } from '@/src/server/core/app-runner-schema-api';
import { CatalogSchemasApi } from '@/src/server/core/catalog-schemas-api';
import { ConfigFileApi } from '@/src/server/core/config-file-api';
import { CoreUtilityApi } from '@/src/server/core/core-utility-api';
import { DeploymentConfigurationApi } from '@/src/server/core/deployment-configuration-api';
import { SettingsApi } from '@/src/server/core/settings-api';
import { AssetApi } from '@/src/server/core/asset-api';
import { BucketApi } from '@/src/server/core/bucket-api';
import { FilesCoreApi } from '@/src/server/core/files-core-api';
import { AdminConsentApi } from '@/src/server/core/admin-consent-api';
import { ExternalServiceConsentApi } from '@/src/server/core/external-service-consent-api';
import { ExternalServiceOpsApi } from '@/src/server/core/external-service-ops-api';
import { QueryAssistantApi } from '@/src/server/core/query-assistant-api';
import { BoardBuilderApi } from '@/src/server/core/board-builder-api';
import { ProjectsCoreApi } from '@/src/server/core/projects-core-api';
import { PluginProvidersApi } from '@/src/server/core/plugin-providers-api';
import { SkillsCoreApi } from '@/src/server/core/skills-core-api';
import { ToolsetOpsApi } from '@/src/server/core/toolset-ops-api';
import { DeploymentAuditApi } from '@/src/server/deployments/audit-api';
import { DeploymentConfigApi } from '@/src/server/deployments/config';
import { ContainersApi } from '@/src/server/deployments/containers';
import { GlobalFirewallApi } from '@/src/server/deployments/global-firewall';
import { HuggingfaceApi } from '@/src/server/deployments/huggingface';
import { ImagesApi } from '@/src/server/deployments/images';
import { McpRegistryApi } from '@/src/server/deployments/mcp-registry';
import { NodePoolsApi } from '@/src/server/deployments/node-pools';
import { WhitelistApi } from '@/src/server/deployments/whitelist';
import { ActivityAuditApi } from '@/src/server/entities/activity-audit-api';
import { AdaptersApi } from '@/src/server/entities/adapters-api';
import { ApplicationRunnersApi } from '@/src/server/entities/application-runners-api';
import { ApplicationsApi } from '@/src/server/entities/applications-api';
import { CoreOrgUnitsApi } from '@/src/server/entities/core-org-units-api';
import { CorePublicationsApi } from '@/src/server/entities/core-publications-api';
import { InterceptorTemplatesApi } from '@/src/server/entities/interceptor-templates-api';
import { InterceptorsApi } from '@/src/server/entities/interceptors-api';
import { KeysApi } from '@/src/server/entities/keys-api';
import { ModelsApi } from '@/src/server/entities/models-api';
import { RolesApi } from '@/src/server/entities/roles-api';
import { RoutesApi } from '@/src/server/entities/routes-api';
import { ToolsetsApi } from '@/src/server/entities/toolsets-api';
import { AnalyticsApi } from '@/src/server/eval/analytics-api';
import { DatasetsApi } from '@/src/server/eval/datasets-api';
import { MetricsApi } from '@/src/server/eval/metrics-api';
import { RunsApi } from '@/src/server/eval/runs-api';
import { StructuredQueryApi } from '@/src/server/eval/structured-query-api';
import { TestSuitesApi } from '@/src/server/eval/test-suites-api';
import { EnrichmentClients } from '@/src/server/publications/resolver/types';
import { TelemetryApi } from '@/src/server/telemetry-api';
import { ThemesApi } from '@/src/server/themes-api';
import { UtilityApi } from '@/src/server/utility-api';
import { ResourceType } from '@/src/types/resource-type';

// Admin APIs
export const modelsApi = new ModelsApi({
  host: process.env.DIAL_ADMIN_API_URL,
});

export const applicationsApi = new ApplicationsApi({
  host: process.env.DIAL_ADMIN_API_URL,
});

export const rolesApi = new RolesApi({
  host: process.env.DIAL_ADMIN_API_URL,
});

export const keysApi = new KeysApi({
  host: process.env.DIAL_ADMIN_API_URL,
});

export const applicationRunnersApi = new ApplicationRunnersApi({
  host: process.env.DIAL_ADMIN_API_URL,
});

export const interceptorsApi = new InterceptorsApi({
  host: process.env.DIAL_ADMIN_API_URL,
});

export const adaptersApi = new AdaptersApi({
  host: process.env.DIAL_ADMIN_API_URL,
});

export const telemetryApi = new TelemetryApi({
  host: process.env.DIAL_ADMIN_API_URL,
});

export const routesApi = new RoutesApi({
  host: process.env.DIAL_ADMIN_API_URL,
});

export const utilityApi = new UtilityApi({
  host: process.env.DIAL_ADMIN_API_URL,
});

export const themesApi = new ThemesApi();

export const activityAuditApi = new ActivityAuditApi({
  host: process.env.DIAL_ADMIN_API_URL,
});

export const interceptorTemplatesApi = new InterceptorTemplatesApi({
  host: process.env.DIAL_ADMIN_API_URL,
});

export const toolSetsApi = new ToolsetsApi({
  host: process.env.DIAL_ADMIN_API_URL,
});

// Deployments management APIs
export const containersApi = new ContainersApi({
  host: process.env.DIAL_DEPLOYMENTS_API_URL,
});

export const imagesApi = new ImagesApi({
  host: process.env.DIAL_DEPLOYMENTS_API_URL,
});

export const whitelistApi = new WhitelistApi({
  host: process.env.DIAL_DEPLOYMENTS_API_URL,
});

export const huggingFaceApi = new HuggingfaceApi({
  host: process.env.DIAL_DEPLOYMENTS_API_URL,
});

export const mcpRegistryApi = new McpRegistryApi({
  host: process.env.DIAL_DEPLOYMENTS_API_URL,
});

export const nodePoolsApi = new NodePoolsApi({
  host: process.env.DIAL_DEPLOYMENTS_API_URL,
});

export const deploymentConfigApi = new DeploymentConfigApi({
  host: process.env.DIAL_DEPLOYMENTS_API_URL,
});

export const deploymentAuditApi = new DeploymentAuditApi({
  host: process.env.DIAL_DEPLOYMENTS_API_URL,
});

export const globalFirewallApi = new GlobalFirewallApi({
  host: process.env.DIAL_DEPLOYMENTS_API_URL,
});

/// Evaluation APIs
export const testSuitesApi = new TestSuitesApi({
  host: process.env.DIAL_EVAL_API_URL,
});

export const datasetsApi = new DatasetsApi({
  host: process.env.DIAL_EVAL_API_URL,
});

export const metricsApi = new MetricsApi({
  host: process.env.DIAL_EVAL_API_URL,
});

export const runsApi = new RunsApi({
  host: process.env.DIAL_EVAL_API_URL,
});

export const analyticsApi = new AnalyticsApi({
  host: process.env.DIAL_EVAL_API_URL,
});

export const structuredQueryApi = new StructuredQueryApi({
  host: process.env.DIAL_EVAL_API_URL,
});

export const analyticsDataApi = new AnalyticsDataApi({
  host: process.env.DIAL_ANALYTICS_API_URL,
});

export const dashboardsApi = new DashboardsApi({
  host: process.env.DIAL_ANALYTICS_API_URL,
});

export const sessionsSourceApi = new SessionsSourceApi({
  host: process.env.DIAL_ANALYTICS_API_URL,
});

export const enrichmentRoutesApi = new EnrichmentRoutesApi({
  host: process.env.DIAL_ANALYTICS_API_URL,
});

export const analyticsAuditApi = new AnalyticsAuditApi({
  host: process.env.DIAL_ANALYTICS_API_URL,
});

// The enrichment runner is a separate deployment from the registry above, with its own availability:
// it can be down, or absent entirely, while every analytics read still works.
export const analyticsRunnerApi = new AnalyticsRunnerApi({
  host: process.env.DIAL_ANALYTICS_RUNNER_API_URL,
});

// DIAL Core direct clients (publications migration)
export const bucketApi = new BucketApi({
  host: process.env.DIAL_CORE_API_URL,
});

export const filesCoreApi = new FilesCoreApi({
  host: process.env.DIAL_CORE_API_URL,
});

// Org units (Units API): roles and unit lifecycle on the Folders Storage page.
export const coreOrgUnitsApi = new CoreOrgUnitsApi({
  host: process.env.DIAL_CORE_API_URL,
});

// Skill folder-metadata-only reads (no ZIP/content) — backs the Skill Publications properties view.
export const skillsCoreApi = new SkillsCoreApi({
  host: process.env.DIAL_CORE_API_URL,
});

// Project folder-metadata reads and the whole-bundle/per-file operations (`v2/projects`) — same engine as skills.
export const projectsCoreApi = new ProjectsCoreApi({
  host: process.env.DIAL_CORE_API_URL,
});

// Generic direct-to-Core client for application-resource, toolset-resource, conversation,
// and prompt (migrate-conversations-to-core is the first consumer; the other three types
// switch over in their own changes).
export const assetApi = new AssetApi({
  host: process.env.DIAL_CORE_API_URL,
});

// Toolset-only Core operations (discovered-tools, sign-in, sign-out) with no equivalent
// on the other three versioned types, so they don't fit the generic AssetApi.
export const toolsetOpsApi = new ToolsetOpsApi({
  host: process.env.DIAL_CORE_API_URL,
});

// App-runner resolved-schema read — Core performs the external-schema download and merge.
export const appRunnerSchemaApi = new AppRunnerSchemaApi({
  host: process.env.DIAL_CORE_API_URL,
});

// Catalog-schema reads against Core's merged configuration — the picker's option list and the
// single-schema resolve the values editor renders from.
export const catalogSchemasApi = new CatalogSchemasApi({
  host: process.env.DIAL_CORE_API_URL,
});

export const pluginProvidersApi = new PluginProvidersApi({
  host: process.env.DIAL_CORE_API_URL,
});

// Generic deployment-configuration read (`v1/deployments/{name}/configuration`) — resolves any
// deployment type Core knows, including interceptors, by plain name.
export const deploymentConfigurationApi = new DeploymentConfigurationApi({
  host: process.env.DIAL_CORE_API_URL,
});

// Config-file half of Core's merged configuration — the entities declared in aidial.config.json
// rather than written through the API. Read-only, and separate from assetApi because this route
// family is not bucket-scoped.
export const configFileApi = new ConfigFileApi({
  host: process.env.DIAL_CORE_API_URL,
});

// Core's global-settings singleton, which carries the global interceptor chain.
export const settingsApi = new SettingsApi({
  host: process.env.DIAL_CORE_API_URL,
});

export const externalServiceOpsApi = new ExternalServiceOpsApi({
  host: process.env.DIAL_CORE_API_URL,
});

export const externalServiceConsentApi = new ExternalServiceConsentApi({
  host: process.env.DIAL_CORE_API_URL,
});

export const adminConsentApi = new AdminConsentApi({
  host: process.env.DIAL_CORE_API_URL,
});

export const queryAssistantApi = new QueryAssistantApi({
  host: process.env.DIAL_CORE_API_URL,
});

export const boardBuilderApi = new BoardBuilderApi({
  host: process.env.DIAL_CORE_API_URL,
});

// Deployment listing/lookup, the global-settings singleton, and the caller's identity and access —
// endpoints the admin backend only ever proxied to Core unchanged, or no longer decides.
export const coreUtilityApi = new CoreUtilityApi({
  host: process.env.DIAL_CORE_API_URL,
});

/**
 * Application/toolset-resource content DTOs reject `folderId`/`path`/`version`/`id`
 * (`FAIL_ON_UNKNOWN_PROPERTIES`) — those must be stripped before `put`. Conversation/prompt
 * content DTOs are the opposite: they require `path`/`folderId` back on the body (confirmed by
 * reproducing the publications-update 400 with/without the strip), so stripping them there is
 * itself the bug, not the fix.
 */
const RESOURCE_TYPES_STRIPPED_BEFORE_PUT: ReadonlySet<ResourceType> = new Set([
  ResourceType.APPLICATION,
  ResourceType.TOOLSET,
]);

// Publications talk to DIAL Core directly, including per-resource enrichment (asset get/put)
// for the four ResourceController-served types (application/toolset versioned, conversation/
// prompt versionless), now that the assets→Core migration has landed AssetApi.
// File resources were already Core-native via filesCoreApi since Phase 1.
const publicationEnrichmentClients: EnrichmentClients = {
  getAsset: (token, path, type, etag) => assetApi.getMergedWithEtag(token, type, path, etag),
  updateAsset: (token, asset, type, etag) =>
    assetApi.put(
      token,
      type,
      RESOURCE_TYPES_STRIPPED_BEFORE_PUT.has(type)
        ? (asset as { _metadata: { path: string } })._metadata.path
        : (asset as { path: string }).path,
      // `_metadata` rides the enriched review copies — stripped for every type (the config DTOs
      // 400 on it, the prompt/conversation DTOs would store it verbatim); the flat identity strip
      // stays application/toolset-only per the DTO contract above.
      stripMetadata(
        RESOURCE_TYPES_STRIPPED_BEFORE_PUT.has(type)
          ? stripAssetIdentityFields(asset as { folderId?: string; path?: string; version?: string; id?: string })
          : asset,
      ),
      { etag },
    ),
  getBucket: (token) => bucketApi.getBucket(token),
  getFileMetadata: (token, path) => filesCoreApi.getFileMetadata(token, path),
  uploadFile: (token, path, file) => filesCoreApi.uploadFile(token, path, file),
  getSkillMetadata: (token, path) => skillsCoreApi.getSkillMetadata(token, path),
  getProjectMetadata: (token, path) => projectsCoreApi.getProjectMetadata(token, path),
};

export const publicationsApi = new CorePublicationsApi(
  { host: process.env.DIAL_CORE_API_URL },
  publicationEnrichmentClients,
);
