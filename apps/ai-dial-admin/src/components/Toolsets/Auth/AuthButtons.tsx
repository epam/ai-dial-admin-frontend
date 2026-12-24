'use client';

import { useRouter } from 'next/navigation';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { IconLogin, IconLogout } from '@tabler/icons-react';

import LoginPopup from '@/src/components/Toolsets/Auth/LoginPopup';
import LogoutConfirmationPopup from '@/src/components/Toolsets/Auth/LogoutConfirmationPopup';
import HeaderActions from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/HeaderActions';
import { AdaptiveHeaderAction } from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/models';
import { ToolsetI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useNotification } from '@/src/context/NotificationContext';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { Toolset, ToolsetAuthCredentialLevel, ToolsetAuthType } from '@/src/models/dial/toolset';
import { ServerActionResponse } from '@/src/models/server-action';
import { ApplicationRoute } from '@/src/types/routes';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { getUrnForEntity } from '@/src/utils/open-in-new-tab';
import {
  encodeToolsetRedirectState,
  isFullLoggedInToToolset,
  isUserLoggedInToToolset,
  isAdminLoggedInToToolset,
} from '@/src/utils/toolset/toolset-auth';
import { getLevels, setLevels, setUrl } from './utils';

export const TOOLSET_AUTH_REDIRECT_URL = '/toolset-signin';

let isSignInProcessed = false;

interface Props {
  view: ApplicationRoute;
  oAuthCode?: string | null;
  selectedToolset: Toolset;
  publicationName?: string;
  publicationPath?: string;
  signInToolset: (
    toolset: any,
    type: ToolsetAuthCredentialLevel,
    redirectUrl: string,
    apiKeyValue?: string,
    code?: string,
  ) => Promise<ServerActionResponse>;
  signOutToolset: (toolset: any, type: ToolsetAuthCredentialLevel) => Promise<ServerActionResponse>;
}

const AuthButtons: FC<Props> = ({
  selectedToolset,
  publicationName,
  oAuthCode,
  view,
  publicationPath,
  signInToolset,
  signOutToolset,
}) => {
  const t = useI18n();
  const router = useRouter();
  const { showNotification } = useNotification();
  const getReqRef = useRef(useProtectedRequest());
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isLogoutConfirmationOpen, setIsLogoutConfirmationOpen] = useState(false);

  const isToolsetFullSignedIn = useMemo(() => {
    return isFullLoggedInToToolset(selectedToolset);
  }, [selectedToolset]);

  const isUserLevelSignedIn = useMemo(() => {
    return isUserLoggedInToToolset(selectedToolset);
  }, [selectedToolset]);

  const isOrgLevelSignedIn = useMemo(() => {
    return isAdminLoggedInToToolset(selectedToolset);
  }, [selectedToolset]);

  const startOAuthFlow = useCallback(
    (levels: ToolsetAuthCredentialLevel[]) => {
      const authSettings = selectedToolset.authSettings!;
      const url = new URL(authSettings.authorizationEndpoint as string);
      url.searchParams.set('response_type', 'code');
      url.searchParams.set('client_id', authSettings.clientId as string);

      setLevels(levels);
      setUrl(view, { ...selectedToolset, requestName: publicationName, path: publicationPath });

      url.searchParams.set('redirect_uri', `${window.location.origin}${TOOLSET_AUTH_REDIRECT_URL}`);
      if (authSettings.codeChallenge) {
        url.searchParams.set('code_challenge', authSettings.codeChallenge);
      }
      if (authSettings.codeChallengeMethod) {
        url.searchParams.set('code_challenge_method', authSettings.codeChallengeMethod);
      }
      const state = {
        callbackUrl: window.location.pathname,
        toolsetId: selectedToolset.name,
        credentialsLevel: authSettings.authenticationType,
      };
      url.searchParams.set('state', encodeToolsetRedirectState(state));
      if (authSettings.scopesSupported) {
        url.searchParams.set('scope', authSettings.scopesSupported.join(' '));
      }

      window.location.assign(url.toString());
    },
    [publicationName, publicationPath, selectedToolset, view],
  );

  const onLogin = useCallback(
    (levels: ToolsetAuthCredentialLevel[], apiKeyValue: string) => {
      if (!levels.length) {
        return;
      }

      const authSettings = selectedToolset.authSettings;
      if (authSettings && authSettings?.authenticationType === ToolsetAuthType.OAUTH) {
        startOAuthFlow(levels);
      } else {
        setIsLoginModalOpen(false);

        let completedCount = 0;
        let hasError = false;
        let hasSuccess = false;

        levels.forEach((level) => {
          getReqRef
            .current(
              signInToolset,
              selectedToolset,
              level,
              `${window.location.origin}${TOOLSET_AUTH_REDIRECT_URL}`,
              apiKeyValue,
            )
            .then((res) => {
              completedCount++;
              if (res.success) {
                hasSuccess = true;
              } else {
                hasError = true;
                showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
              }

              if (completedCount === levels.length) {
                if (!hasError) {
                  showNotification(
                    getSuccessNotification(t(ToolsetI18nKey.SuccessLogin), t(ToolsetI18nKey.SuccessLoginDescription)),
                  );
                }
                // A push to the page's own URL does not re-render it, so re-read the server state instead.
                if (hasSuccess) {
                  router.refresh();
                }
              }
            });
        });
      }
    },
    [selectedToolset, signInToolset, showNotification, t, router, startOAuthFlow],
  );

  const performLogout = useCallback(
    (levels: ToolsetAuthCredentialLevel[]) => {
      setIsLogoutConfirmationOpen(false);
      let completedCount = 0;
      let hasError = false;
      let hasSuccess = false;

      levels.forEach((level) => {
        getReqRef.current(signOutToolset, selectedToolset, level).then((res) => {
          completedCount++;
          if (res.success) {
            hasSuccess = true;
          } else {
            hasError = true;
            showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
          }

          if (completedCount === levels.length) {
            if (!hasError) {
              showNotification(
                getSuccessNotification(t(ToolsetI18nKey.SuccessLogout), t(ToolsetI18nKey.SuccessLogoutDescription)),
              );
            }
            if (hasSuccess) {
              router.refresh();
            }
          }
        });
      });
    },
    [router, selectedToolset, showNotification, t, signOutToolset],
  );

  const onLogout = useCallback(() => {
    // If logged in at both levels, show confirmation modal
    if (isToolsetFullSignedIn) {
      setIsLogoutConfirmationOpen(true);
    } else {
      // If logged in at only one level, proceed directly
      const level = isUserLevelSignedIn ? ToolsetAuthCredentialLevel.USER : ToolsetAuthCredentialLevel.GLOBAL;
      performLogout([level]);
    }
  }, [isToolsetFullSignedIn, isUserLevelSignedIn, performLogout]);

  useEffect(() => {
    if (oAuthCode && !isSignInProcessed) {
      const levels = getLevels();
      if (!levels.length) return;

      isSignInProcessed = true;
      const [currentLevel, ...remainingLevels] = levels;

      getReqRef
        .current(
          signInToolset,
          selectedToolset,
          currentLevel,
          `${window.location.origin}${TOOLSET_AUTH_REDIRECT_URL}`,
          void 0,
          oAuthCode,
        )
        .then((res) => {
          isSignInProcessed = false;
          if (!res.success) {
            showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
            router.push(
              getUrnForEntity(view, { ...selectedToolset, requestName: publicationName, path: publicationPath }),
            );
            return;
          }

          if (remainingLevels.length > 0) {
            // OAuth codes are single-use — initiate a fresh authorization round for the next level
            startOAuthFlow(remainingLevels);
          } else {
            showNotification(
              getSuccessNotification(t(ToolsetI18nKey.SuccessLogin), t(ToolsetI18nKey.SuccessLoginDescription)),
            );
            router.push(
              getUrnForEntity(view, { ...selectedToolset, requestName: publicationName, path: publicationPath }),
            );
          }
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const authType = selectedToolset.authSettings?.authenticationType;
  const actions = useMemo(() => {
    const result: AdaptiveHeaderAction[] = [];
    if (authType && authType !== ToolsetAuthType.NONE) {
      if (isUserLevelSignedIn || isOrgLevelSignedIn) {
        result.push({
          id: 'log-out',
          label: t(ToolsetI18nKey.LogOut),
          icon: <IconLogout {...BASE_BUTTON_ICON_PROPS} aria-hidden />,
          onClick: onLogout,
        });
      }
      if (!isToolsetFullSignedIn) {
        result.push({
          id: 'log-in',
          label: t(ToolsetI18nKey.LogIn),
          icon: <IconLogin {...BASE_BUTTON_ICON_PROPS} aria-hidden />,
          onClick: () => setIsLoginModalOpen(true),
        });
      }
    }
    return result;
  }, [authType, isUserLevelSignedIn, isOrgLevelSignedIn, isToolsetFullSignedIn, onLogout, t]);

  return (
    <>
      <HeaderActions actions={actions} />
      {isLoginModalOpen && (
        <LoginPopup
          type={selectedToolset.authSettings?.authenticationType}
          isModalOpen={isLoginModalOpen}
          isLoggedInAsUser={isUserLevelSignedIn}
          isLoggedInAsOrganization={isOrgLevelSignedIn}
          onClose={() => setIsLoginModalOpen(false)}
          onLogin={onLogin}
        />
      )}
      {isLogoutConfirmationOpen && (
        <LogoutConfirmationPopup
          isModalOpen={isLogoutConfirmationOpen}
          isLoggedInAsUser={isUserLevelSignedIn}
          isLoggedInAsOrganization={isOrgLevelSignedIn}
          onClose={() => setIsLogoutConfirmationOpen(false)}
          onConfirm={performLogout}
        />
      )}
    </>
  );
};

export default AuthButtons;
