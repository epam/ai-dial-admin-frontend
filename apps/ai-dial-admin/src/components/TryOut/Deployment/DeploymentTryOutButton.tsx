'use client';

import { FC, useMemo } from 'react';

import Tryout from '@/public/images/icons/tryout.svg';
import HeaderActions from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/HeaderActions';
import { AdaptiveHeaderAction } from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/models';
import DeploymentTryOut from '@/src/components/TryOut/Deployment/DeploymentTryOut';
import { useTryOutSidebar } from '@/src/components/TryOut/hooks/use-try-out-sidebar';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';
import { useI18n } from '@/src/locales/client';

interface Props {
  /** The deployment's id as Core names it. */
  deployment: string;
}

const DeploymentTryOutButton: FC<Props> = ({ deployment }) => {
  const t = useI18n();

  const content = useMemo(
    () => (
      <SaveValidationContextProvider>
        <DeploymentTryOut key={deployment} deployment={deployment} />
      </SaveValidationContextProvider>
    ),
    [deployment],
  );
  const { open } = useTryOutSidebar();

  const actions = useMemo<AdaptiveHeaderAction[]>(
    () => [
      {
        id: 'try-out',
        label: t(ButtonsI18nKey.TryOut),
        icon: <Tryout aria-hidden />,
        onClick: () => open(content),
      },
    ],
    [t, open, content],
  );

  return <HeaderActions actions={actions} />;
};

export default DeploymentTryOutButton;
