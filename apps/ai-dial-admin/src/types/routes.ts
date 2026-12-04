export enum ApplicationRoute {
  Home = '/home',
  SystemProperties = '/system-properties',
  ImportConfig = '/import-config',
  ExportConfig = '/export-config',

  // Entities
  Models = '/models',
  Applications = '/applications',
  Interceptors = '/interceptors',
  Toolsets = '/toolsets',
  Routes = '/routes',

  // Builders
  Adapters = '/adapters',
  ApplicationRunners = '/application-runners',
  InterceptorTemplates = '/interceptor-templates',

  // Platform entities
  PlatformModels = '/platform-models',
  PlatformAppRunners = '/platform-app-runners',
  PlatformCatalogSchemas = '/platform-catalog-schemas',
  PlatformInterceptors = '/platform-interceptors',
  PlatformTranslators = '/platform-translators',
  PlatformPlugins = '/platform-plugins',
  PlatformRoutes = '/platform-routes',
  PlatformRouters = '/platform-routers',
  PlatformPolicyAssignments = '/platform-policy-assignments',
  PlatformInferencePackages = '/platform-inference-packages',
  PlatformRoles = '/platform-roles',
  PlatformKeys = '/platform-keys',
  // Assets
  AssetsApplications = '/assets-applications',
  AssetsToolsets = '/assets-toolsets',
  AssetsAliases = '/assets-aliases',
  Conversations = '/conversations',
  Prompts = '/prompts',
  Files = '/files',
  Skills = '/skills',
  Projects = '/projects',

  // Publications
  FoldersStorage = '/folders-storage',
  Publications = '/publications',
  ApplicationPublications = '/application-publications',
  ToolsetPublications = '/toolset-publications',
  PromptPublications = '/prompt-publications',
  FilePublications = '/file-publications',
  ConversationPublications = '/conversation-publications',
  SkillPublications = '/skill-publications',
  ProjectPublications = '/project-publications',

  // Access Management
  Roles = '/roles',
  Keys = '/keys',

  // Activity
  Dashboard = '/dashboards',
  UsageLog = '/usage-log',
  ActivityAudit = '/activity-audit',

  // Deployments
  Containers = '/containers',
  // The four `*Containers` members below are container *kinds* (what helpers and the `route`/`view`
  // props of the container views switch on), not URLs: every container URL is `Containers`.
  InterceptorContainers = '/interceptor-containers',
  ModelServings = '/model-servings',
  McpContainers = '/mcp-containers',
  AdapterContainers = '/adapter-containers',
  ApplicationContainers = '/application-containers',
  Images = '/deployment-images',

  // evaluations
  TestSuites = '/test-suites',
  TestCases = '/test-cases',
  Datasets = '/datasets',
  Runs = '/runs',
  RunsCompare = '/runs/compare',
  Metrics = '/metrics',
  SystemHealth = '/system-health',

  // Analytics
  AnalyticsQueries = '/queries',
  AnalyticsTables = '/tables',
  AnalyticsPipelines = '/pipelines',
  SessionsTrace = '/sessions',
}
