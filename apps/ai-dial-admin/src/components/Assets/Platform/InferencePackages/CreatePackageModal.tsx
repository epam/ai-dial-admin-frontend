'use client';

import { Input, Popup, Step, StepStatus, Steps } from '@epam/ai-dial-ui-kit';
import { useRouter } from 'next/navigation';
import { FC, useCallback, useMemo, useRef, useState } from 'react';

import { createPackage } from '@/src/app/[lang]/platform-inference-packages/actions';
import { PackageCreateStep } from '@/src/components/Assets/Platform/InferencePackages/constants';
import DeploymentRowsPicker from '@/src/components/Assets/Platform/InferencePackages/DeploymentRowsPicker';
import { useDeploymentRows } from '@/src/components/Assets/Platform/InferencePackages/use-deployment-rows';
import IdControl from '@/src/components/BaseControls/Id/Id';
import StepperModalButtons from '@/src/components/Common/StepperModalButtons/StepperModalButtons';
import { getStepStatusLabels } from '@/src/components/Common/Steps/utils';
import { ButtonsI18nKey, EntityFieldsI18nKey, InferencePackagesI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { ApplicationRoute } from '@/src/types/routes';
import {
  getCreateEntityTitle,
  getCreateNotificationDescription,
  getCreateNotificationTitle,
} from '@/src/utils/entities/create-entity';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { getUrnForEntity } from '@/src/utils/open-in-new-tab';
import { isPackageNameValid } from '@/src/utils/packages/name';
import { getErrorForName } from '@/src/utils/validation/name-error';

const ROUTE = ApplicationRoute.PlatformInferencePackages;

interface Props {
  isOpen: boolean;
  names: string[];
  onClose: () => void;
}

/**
 * Two-step creation of one package: the name and description, then the models and aliases it names. Core keeps
 * no display name, so the name typed here is the identity and cannot change afterwards.
 */
const CreatePackageModal: FC<Props> = ({ isOpen, names, onClose }) => {
  const t = useI18n();
  const router = useRouter();
  const { showNotification } = useNotification();
  const protectedRequest = useProtectedRequest();
  const [step, setStep] = useState(PackageCreateStep.Properties);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const isCreatingRef = useRef(false);
  const isDeploymentsStep = step === PackageCreateStep.Deployments;
  const { rows, isLoading } = useDeploymentRows(isOpen);

  const isNameFormatValid = isPackageNameValid(name);
  const isPropertiesValid = !getErrorForName(name, names, t) && isNameFormatValid;
  const isDeploymentsComplete = selected.length > 0;

  const steps = useMemo<Step[]>(
    () => [
      {
        id: PackageCreateStep.Properties,
        name: t(InferencePackagesI18nKey.StepProperties),
        status: isPropertiesValid ? StepStatus.VALID : undefined,
      },
      {
        id: PackageCreateStep.Deployments,
        name: t(InferencePackagesI18nKey.StepDeployments),
        status: isDeploymentsStep && isDeploymentsComplete ? StepStatus.VALID : undefined,
      },
    ],
    [t, isPropertiesValid, isDeploymentsStep, isDeploymentsComplete],
  );

  const onChangeStep = useCallback(
    (id: string) => {
      if (id === PackageCreateStep.Deployments && !isPropertiesValid) return;
      setStep(id as PackageCreateStep);
    },
    [isPropertiesValid],
  );

  const onSubmit = useCallback(async () => {
    if (!isPropertiesValid || !isDeploymentsComplete || isCreatingRef.current) return;
    isCreatingRef.current = true;
    setIsCreating(true);
    const entityName = name.trim();
    try {
      const res = await protectedRequest(createPackage, { name: entityName, deployments: selected, description });
      if (!res.success) {
        showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
        return;
      }
      showNotification(
        getSuccessNotification(
          getCreateNotificationTitle(ROUTE, t),
          getCreateNotificationDescription(ROUTE, entityName, t),
        ),
      );
      router.push(getUrnForEntity(ROUTE, { name: entityName }));
      onClose();
    } finally {
      isCreatingRef.current = false;
      setIsCreating(false);
    }
  }, [
    isPropertiesValid,
    isDeploymentsComplete,
    name,
    selected,
    description,
    protectedRequest,
    showNotification,
    t,
    router,
    onClose,
  ]);

  const title = getCreateEntityTitle(ROUTE, t);

  return (
    <Popup open={isOpen} header={title} portalId="CreateInferencePackage" onClose={onClose}>
      <div className="flex flex-col overflow-auto px-6 py-4 gap-y-6">
        <Steps
          steps={steps}
          currentStep={step}
          onChangeStep={onChangeStep}
          ariaLabel={title}
          statusLabels={getStepStatusLabels(t)}
        />
        <div hidden={isDeploymentsStep} className="flex flex-col gap-y-6">
          <IdControl
            label={t(EntityFieldsI18nKey.name)}
            placeholder={t(InferencePackagesI18nKey.NamePlaceholder)}
            entity={{ name }}
            names={names}
            externalError={name && !isNameFormatValid ? t(InferencePackagesI18nKey.NameInvalid) : undefined}
            onChangeEntity={(entity) => setName(entity.name ?? '')}
          />
          <Input
            id="description"
            labelProps={{ label: t(EntityFieldsI18nKey.description) }}
            placeholder={t(InferencePackagesI18nKey.DescriptionPlaceholder)}
            value={description}
            onChange={(value) => setDescription(value ?? '')}
          />
        </div>
        {isDeploymentsStep && (
          <DeploymentRowsPicker rows={rows} selected={selected} isLoading={isLoading} onChange={setSelected} />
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

export default CreatePackageModal;
