import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { ReactNode } from 'react';

// @ts-ignore
import '@epam/ai-dial-ui-kit/styles.css';
import '@epam/ai-dial-react-file-manager/styles.css';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

// @ts-ignore
import '@/src/app/[lang]/global.scss';

import { coreUtilityApi, telemetryApi, themesApi } from '@/src/app/api/api';
import Content from '@/src/components/Content/Content';
import Header from '@/src/components/Header/Header';
import Menu from '@/src/components/Menu/Menu';
import { SIGN_IN_LINK } from '@/src/constants/auth';
import { AppContextProvider } from '@/src/context/AppContext';
import { AssetFolderProviders } from '@/src/context/assets/AssetFolderProviders';
import { HelpTopicProvider } from '@/src/context/HelpTopicContext';
import { I18nProvider } from '@/src/context/I18nProvider';
import { NextAuthProvider } from '@/src/context/NextAuthProvider';
import { NotificationProvider } from '@/src/context/NotificationContext';
import { OrgUnitsProvider } from '@/src/context/OrgUnitsContext';
import { RuleFolderProvider } from '@/src/context/RuleFolderContext';
import { ThemeProvider } from '@/src/context/ThemeContext';
import { ResourcesDefaults } from '@/src/models/deployments/containers';
import { AccessMode } from '@/src/models/user-access';
import { isSessionsSourceAvailable } from '@/src/server/analytics/sessions-availability';
import { getUserAccess } from '@/src/server/user-access';
import { FeatureFlags } from '@/src/models/feature-flags';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsInvalidSession } from '@/src/utils/auth/is-valid-session';
import { getIsAdminApiEnabled } from '@/src/utils/env/get-admin-api-toggle';
import { getIsAnalyticsEnabled } from '@/src/utils/env/get-analytics-toggle';
import { getIsCustomDashboardsEnabled } from '@/src/utils/env/get-custom-dashboards-toggle';
import { getIsCsvStreamingEnabled } from '@/src/utils/env/get-csv-streaming-toggle';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { getMenuItems } from '@/src/utils/env/get-menu-items';
import { extractTelemetryMaxRangeMs } from '@/src/utils/telemetry';
import { isValueTruthy } from '@/src/utils/types';
import { normalizeUrl } from '@/src/utils/url';
import { getAppName } from '@/src/utils/env/get-app-name';

export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const isEnableAuth = getIsEnableAuthToggle();
  const docLink = normalizeUrl(process.env.DIAL_ADMIN_DOCUMENTATION);
  const token = await getUserToken(isEnableAuth, headers(), cookies());
  const isInvalidSession = await getIsInvalidSession(isEnableAuth, token);

  if (isInvalidSession) {
    return redirect(SIGN_IN_LINK);
  }

  const isAnalyticsEnabled = getIsAnalyticsEnabled();
  const isSessionsFlagOn = isAnalyticsEnabled && isValueTruthy(process.env.ANALYTICS_SESSIONS_ENABLED);
  const featureFlags: FeatureFlags = {
    adminApiEnabled: getIsAdminApiEnabled(),
    dashboardEnabled: !process.env.DISABLE_MENU_ITEMS?.toLowerCase().includes('dashboard'),
    deploymentsEnabled: isValueTruthy(process.env.DEPLOYMENTS_ENABLED),
    evaluationEnabled: process.env.DIAL_EVAL_API_URL != null,
    mcpRegistryEnabled: isValueTruthy(process.env.MCP_REGISTRY_ENABLED),
    hfEnabled: isValueTruthy(process.env.HF_ENABLED),
    analyticsEnabled: isAnalyticsEnabled,
    analyticsSessionsEnabled: isSessionsFlagOn && (await isSessionsSourceAvailable(token)),
    analyticsUsageEnabled: isAnalyticsEnabled && isValueTruthy(process.env.ANALYTICS_USAGE_ENABLED),
    analyticsCustomDashboardsEnabled: getIsCustomDashboardsEnabled(),
    analyticsCsvStreamingEnabled: getIsCsvStreamingEnabled(),
    queryAssistantEnabled: isAnalyticsEnabled && !!process.env.DIAL_QUERY_ASSISTANT_DEPLOYMENT,
    schedulerEnabled: process.env.DIAL_EVAL_API_URL != null && isValueTruthy(process.env.EVAL_SCHEDULER_ENABLED),
    policyJsonEditorEnabled: isValueTruthy(process.env.POLICY_JSON_EDITOR_ENABLED),
  };

  const [themesConfiguration, themesImages] = await Promise.all([
    themesApi.getThemesConfiguration(),
    themesApi.getImages(),
  ]);

  // Identity is informational (id, email); access decides everything else and was already resolved by the root layout.
  const [userAccess, userInfo] = await Promise.all([getUserAccess(), coreUtilityApi.getUserInfo(token)]);

  // The datasets read is admin-only, so a unit user would only be refused.
  const telemetryMaxRangeMs =
    featureFlags.adminApiEnabled && userAccess.mode !== AccessMode.UNIT
      ? extractTelemetryMaxRangeMs(await telemetryApi.getDatasets(token))
      : undefined;

  return (
    <I18nProvider locale={lang}>
      <NextAuthProvider>
        <AppContextProvider
          themeUrl={normalizeUrl(process.env.THEMES_CONFIG_URL)}
          featureFlags={featureFlags}
          disableDeploymentsJSONEditor={isValueTruthy(process.env.DEPLOYMENTS_DISABLE_JSON_EDITOR)}
          resourcesDefaults={JSON.parse(process.env.DEPLOYMENTS_RESOURCES_DEFAULTS || '{}') as ResourcesDefaults}
          telemetryMaxRangeMs={telemetryMaxRangeMs}
          codeAppEditorUrl={process.env.CODE_APP_EDITOR_URL}
          userInfo={userInfo.response?.userInfo}
          userAccess={userAccess}
          isEnableAuth={isEnableAuth}
        >
          <ThemeProvider themesConfiguration={themesConfiguration} themeImages={themesImages}>
            <OrgUnitsProvider>
              <RuleFolderProvider attributes={process.env.PUBLICATION_FILTERS || 'title,role,dial_roles'}>
                <AssetFolderProviders>
                  <NotificationProvider>
                    <HelpTopicProvider docLink={docLink}>
                      <div className="flex flex-col size-full">
                        <Header isEnableAuth={isEnableAuth} docLink={docLink} appName={getAppName()} />
                        <div className="flex-1 min-h-0">
                          <div className="flex flex-row h-full relative lg:gap-px">
                            <Menu
                              disableMenuItems={getMenuItems(process.env.DISABLE_MENU_ITEMS)}
                              appName={getAppName()}
                            />
                            <Content>{children}</Content>
                          </div>
                        </div>
                      </div>
                    </HelpTopicProvider>
                  </NotificationProvider>
                </AssetFolderProviders>
              </RuleFolderProvider>
            </OrgUnitsProvider>
          </ThemeProvider>
        </AppContextProvider>
      </NextAuthProvider>
    </I18nProvider>
  );
}
