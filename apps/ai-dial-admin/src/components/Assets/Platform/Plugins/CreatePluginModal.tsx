'use client';

import { Popup, Step, StepStatus, Steps } from '@epam/ai-dial-ui-kit';
import { useRouter } from 'next/navigation';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import PluginCreateProperties from '@/src/components/Assets/Platform/Plugins/CreateProperties';
import { PluginCreateEntity } from '@/src/components/Assets/Platform/Plugins/models';
import PluginSettings from '@/src/components/Assets/Platform/Plugins/Settings';
import { usePluginProviders } from '@/src/components/Assets/Platform/Plugins/use-plugin-providers';
import { usePluginSettings } from '@/src/components/Assets/Platform/Plugins/use-plugin-settings';
import StepperModalButtons from '@/src/components/Common/StepperModalButtons/StepperModalButtons';
import { getStepStatusLabels } from '@/src/components/Common/Steps/utils';
import { ButtonsI18nKey, TabsI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useSaveValidationContext } from '@/src/context/SaveValidationContext';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { AssetWithVersion } from '@/src/models/dial/deployment-asset';
import { ServerActionResponse } from '@/src/models/server-action';
import { ApplicationRoute } from '@/src/types/routes';
import {
  getCreateEntityTitle,
  getCreateNotificationDescription,
  getCreateNotificationTitle,
} from '@/src/utils/entities/create-entity';
import { PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { getUrnForEntity } from '@/src/utils/open-in-new-tab';
import { getErrorForName } from '@/src/utils/validation/name-error';

enum PluginCreateStep {
  Properties = 'Properties',
  Settings = 'Settings',
}

interface Props {
  isOpen: boolean;
  names: string[];
  onClose: () => void;
  onCreate: (entity: AssetWithVersion) => Promise<ServerActionResponse>;
}

const CreatePluginModal: FC<Props> = ({ isOpen, names, onClose, onCreate }) => {
  const t = useI18n();
  const router = useRouter();
  const { showNotification } = useNotification();
  const { isValid } = useSaveValidationContext();
  const protectedRequest = useProtectedRequest();
  const providerState = usePluginProviders();
  const [draft, setDraft] = useState<PluginCreateEntity>({ name: '', pluginId: '', settings: {} });
  const [step, setStep] = useState(PluginCreateStep.Properties);
  const [isCreating, setIsCreating] = useState(false);
  const isCreatingRef = useRef(false);
  const hasChangedStep = useRef(false);
  const propertiesHeadingRef = useRef<HTMLHeadingElement>(null);
  const settingsHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!hasChangedStep.current) return;
    if (step === PluginCreateStep.Settings) settingsHeadingRef.current?.focus();
    else propertiesHeadingRef.current?.focus();
  }, [step]);

  const onChangeSettings = useCallback((settings: Record<string, unknown>) => {
    setDraft((current) => ({ ...current, settings }));
  }, []);
  const settingsDraft = usePluginSettings(draft.settings, onChangeSettings);
  const provider = providerState.providers.find((item) => item.id === draft.pluginId);
  const isPropertiesValid = !!draft.name?.trim() && !getErrorForName(draft.name, names, t) && !!provider;
  const isSettingsValid = settingsDraft.isValid;
  const steps = useMemo<Step[]>(
    () => [
      {
        id: PluginCreateStep.Properties,
        name: t(TabsI18nKey.Properties),
        status: isPropertiesValid ? StepStatus.VALID : undefined,
      },
      {
        id: PluginCreateStep.Settings,
        name: t(TabsI18nKey.Settings),
        status: isSettingsValid ? StepStatus.VALID : undefined,
      },
    ],
    [isPropertiesValid, isSettingsValid, t],
  );

  const onChangeStep = useCallback(
    (id: string) => {
      if (!settingsDraft.isValid || (id === PluginCreateStep.Settings && !isPropertiesValid)) return;
      hasChangedStep.current = true;
      setStep(id as PluginCreateStep);
    },
    [isPropertiesValid, settingsDraft.isValid],
  );

  const onSubmit = useCallback(async () => {
    if (!isPropertiesValid || !isSettingsValid || !isValid || isCreatingRef.current) return;
    isCreatingRef.current = true;
    setIsCreating(true);
    const entity = { ...draft, name: draft.name?.trim(), folderId: `${PLATFORM_ROOT_FOLDER}/` };
    try {
      const result = await protectedRequest(onCreate, entity as unknown as AssetWithVersion);
      if (!result.success) {
        showNotification(getErrorNotification(result.errorHeader, result.errorMessage, result.requestId));
        return;
      }
      showNotification(
        getSuccessNotification(
          getCreateNotificationTitle(ApplicationRoute.PlatformPlugins, t),
          getCreateNotificationDescription(ApplicationRoute.PlatformPlugins, entity.name ?? '', t),
        ),
      );
      const created = result.response
        ? {
            ...entity,
            ...result.response,
            name: result.response._metadata?.name || result.response.name || entity.name,
          }
        : entity;
      router.push(getUrnForEntity(ApplicationRoute.PlatformPlugins, created));
      onClose();
    } finally {
      isCreatingRef.current = false;
      setIsCreating(false);
    }
  }, [
    draft,
    isPropertiesValid,
    isSettingsValid,
    isValid,
    onClose,
    onCreate,
    protectedRequest,
    router,
    showNotification,
    t,
  ]);

  const title = getCreateEntityTitle(ApplicationRoute.PlatformPlugins, t);
  return (
    <Popup open={isOpen} header={title} portalId="CreatePlugin" onClose={onClose}>
      <div className="flex flex-col overflow-auto px-6 py-4 gap-y-6">
        <Steps
          steps={steps}
          currentStep={step}
          onChangeStep={onChangeStep}
          ariaLabel={title}
          statusLabels={getStepStatusLabels(t)}
        />
        <div hidden={step !== PluginCreateStep.Properties}>
          <h2 ref={propertiesHeadingRef} tabIndex={-1} className="sr-only">
            {t(TabsI18nKey.Properties)}
          </h2>
          <PluginCreateProperties
            entity={draft}
            names={names}
            providerState={providerState}
            onChangeEntity={(entity) => setDraft(entity as PluginCreateEntity)}
            isModal
          />
        </div>
        {step === PluginCreateStep.Settings && (
          <div className="flex h-[540px] flex-col">
            <h2 ref={settingsHeadingRef} tabIndex={-1} className="sr-only">
              {t(TabsI18nKey.Settings)}
            </h2>
            <div className="flex flex-1 min-h-0">
              <PluginSettings
                value={draft.settings ?? {}}
                schema={provider?.settingsSchema}
                jsonText={settingsDraft.text}
                isJsonValid={settingsDraft.isValid}
                onChangeText={settingsDraft.onChangeText}
                onChangeValue={settingsDraft.onChangeValue}
              />
            </div>
          </div>
        )}
      </div>
      <StepperModalButtons
        steps={steps}
        currentStep={steps.find((item) => item.id === step)}
        finishButtonLabel={t(ButtonsI18nKey.Create)}
        isLoading={isCreating}
        onChangeStep={onChangeStep}
        onFinishClick={onSubmit}
        onClose={onClose}
      />
    </Popup>
  );
};

export default CreatePluginModal;
