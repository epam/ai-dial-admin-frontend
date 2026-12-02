'use client';

import {
  Input,
  Label,
  Popup,
  RadioGroup,
  RadioGroupOrientation,
  Select,
  Step,
  StepStatus,
  Steps,
} from '@epam/ai-dial-ui-kit';
import { useRouter } from 'next/navigation';
import { FC, useCallback, useMemo, useRef, useState } from 'react';

import { createPolicyAssignment } from '@/src/app/[lang]/platform-policy-assignments/actions';
import AllModelsBanner from '@/src/components/Assets/Platform/PolicyAssignments/AllModelsBanner';
import {
  DeploymentsMode,
  KIND_OPTIONS,
  PolicyCreateStep,
  QUANTITY_OPTIONS,
} from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import DeploymentsPicker from '@/src/components/Assets/Platform/PolicyAssignments/DeploymentsPicker';
import LimitRows from '@/src/components/Assets/Platform/PolicyAssignments/LimitRows';
import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import SubjectControl from '@/src/components/Assets/Platform/PolicyAssignments/SubjectControl';
import { useModelNames } from '@/src/components/Assets/Platform/PolicyAssignments/use-model-names';
import IdControl from '@/src/components/BaseControls/Id/Id';
import StepperModalButtons from '@/src/components/Common/StepperModalButtons/StepperModalButtons';
import { getStepStatusLabels } from '@/src/components/Common/Steps/utils';
import {
  ButtonsI18nKey,
  EntityFieldsI18nKey,
  EntityPlaceholdersI18nKey,
  PolicyAssignmentsI18nKey,
  TabsI18nKey,
} from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { PolicyKind, PolicyQuantity } from '@/src/models/dial/policy';
import { ApplicationRoute } from '@/src/types/routes';
import {
  getCreateEntityTitle,
  getCreateNotificationDescription,
  getCreateNotificationTitle,
} from '@/src/utils/entities/create-entity';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { getUrnForEntity } from '@/src/utils/open-in-new-tab';
import { ALL_DEPLOYMENTS, isDeploymentsValid } from '@/src/utils/policies/deployments';
import { areLimitsValid, createLimitRow } from '@/src/utils/policies/limits';
import { isPolicyPathElementValid } from '@/src/utils/policies/path';
import { EMPTY_SUBJECT, isSubjectValid } from '@/src/utils/policies/subject-draft';
import { getErrorForName } from '@/src/utils/validation/name-error';

const ROUTE = ApplicationRoute.PlatformPolicyAssignments;

const createDraft = (): PolicyAssignmentEntity => ({
  name: '',
  costObject: '',
  quantity: PolicyQuantity.COST,
  kind: PolicyKind.BUDGET,
  limits: [createLimitRow()],
  subject: EMPTY_SUBJECT,
  deployments: ALL_DEPLOYMENTS,
});

interface Props {
  isOpen: boolean;
  names: string[];
  onClose: () => void;
}

/**
 * Two-step creation of one Policy Assignment. Step 1 holds everything that defines the budget, step 2 the
 * deployments it covers. Behind the one entity Core gets two records; `createPolicyAssignment` writes both.
 */
const CreatePolicyAssignmentModal: FC<Props> = ({ isOpen, names, onClose }) => {
  const t = useI18n();
  const router = useRouter();
  const { showNotification } = useNotification();
  const protectedRequest = useProtectedRequest();
  const [step, setStep] = useState(PolicyCreateStep.Properties);
  const [draft, setDraft] = useState<PolicyAssignmentEntity>(createDraft);
  const [isCreating, setIsCreating] = useState(false);
  const isCreatingRef = useRef(false);
  const isDeploymentsStep = step === PolicyCreateStep.Deployments;
  const { names: modelNames, isLoading: isLoadingModels } = useModelNames(isOpen);

  const costObject = draft.costObject.trim();
  const isNameValid = !getErrorForName(draft.name, names, t) && isPolicyPathElementValid(draft.name);
  const isCostObjectValid = !!costObject && isPolicyPathElementValid(costObject);
  const isPropertiesValid =
    isNameValid && isCostObjectValid && areLimitsValid(draft.limits) && isSubjectValid(draft.subject);
  const isDeploymentsComplete = isDeploymentsValid(draft.deployments);

  const kindOptions = useMemo(
    () => KIND_OPTIONS.map((kind) => ({ value: kind, label: t(PolicyAssignmentsI18nKey.KindBudget) })),
    [t],
  );
  const quantityOptions = useMemo(
    () => QUANTITY_OPTIONS.map((quantity) => ({ value: quantity, label: t(PolicyAssignmentsI18nKey.QuantityCost) })),
    [t],
  );
  const deploymentItems = useMemo(
    () => [
      { value: DeploymentsMode.All, label: t(PolicyAssignmentsI18nKey.DeploymentsAll) },
      { value: DeploymentsMode.Specific, label: t(PolicyAssignmentsI18nKey.DeploymentsSpecific) },
    ],
    [t],
  );

  const steps = useMemo<Step[]>(
    () => [
      {
        id: PolicyCreateStep.Properties,
        name: t(TabsI18nKey.Properties),
        status: isPropertiesValid ? StepStatus.VALID : undefined,
      },
      {
        id: PolicyCreateStep.Deployments,
        name: t(PolicyAssignmentsI18nKey.Deployments),
        status: isDeploymentsStep && isDeploymentsComplete ? StepStatus.VALID : undefined,
      },
    ],
    [t, isPropertiesValid, isDeploymentsStep, isDeploymentsComplete],
  );

  const onChangeDraft = useCallback((patch: Partial<PolicyAssignmentEntity>) => {
    setDraft((current) => ({ ...current, ...patch }));
  }, []);

  const onChangeStep = useCallback(
    (id: string) => {
      if (id === PolicyCreateStep.Deployments && !isPropertiesValid) return;
      setStep(id as PolicyCreateStep);
    },
    [isPropertiesValid],
  );

  const onChangeDeploymentsMode = useCallback(
    (mode: string) => onChangeDraft({ deployments: { ...draft.deployments, mode: mode as DeploymentsMode } }),
    [draft.deployments, onChangeDraft],
  );

  const onChangeDeploymentNames = useCallback(
    (selected: string[]) => onChangeDraft({ deployments: { mode: DeploymentsMode.Specific, names: selected } }),
    [onChangeDraft],
  );

  const onSubmit = useCallback(async () => {
    if (!isPropertiesValid || !isDeploymentsComplete || isCreatingRef.current) return;
    isCreatingRef.current = true;
    setIsCreating(true);
    const entity: PolicyAssignmentEntity = { ...draft, name: draft.name.trim(), costObject };
    try {
      const res = await protectedRequest(createPolicyAssignment, entity);
      if (!res.success) {
        showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
        return;
      }
      showNotification(
        getSuccessNotification(
          getCreateNotificationTitle(ROUTE, t),
          getCreateNotificationDescription(ROUTE, entity.name, t),
        ),
      );
      router.push(getUrnForEntity(ROUTE, { name: entity.name, folderId: `${costObject}/` }));
      onClose();
    } finally {
      isCreatingRef.current = false;
      setIsCreating(false);
    }
  }, [
    isPropertiesValid,
    isDeploymentsComplete,
    draft,
    costObject,
    protectedRequest,
    showNotification,
    t,
    router,
    onClose,
  ]);

  const title = getCreateEntityTitle(ROUTE, t);

  return (
    <Popup open={isOpen} header={title} portalId="CreatePolicyAssignment" onClose={onClose}>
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
            label={t(EntityFieldsI18nKey.id)}
            placeholder={t(EntityPlaceholdersI18nKey.Id)}
            entity={draft}
            names={names}
            externalError={
              draft.name && !isPolicyPathElementValid(draft.name)
                ? t(PolicyAssignmentsI18nKey.InvalidPathElement)
                : undefined
            }
            onChangeEntity={(entity) => onChangeDraft({ name: entity.name ?? '' })}
          />
          <Input
            id="costObject"
            labelProps={{ label: t(PolicyAssignmentsI18nKey.CostObject), required: true }}
            placeholder={t(PolicyAssignmentsI18nKey.CostObjectPlaceholder)}
            value={draft.costObject}
            invalid={!!draft.costObject && !isCostObjectValid}
            error={draft.costObject && !isCostObjectValid ? t(PolicyAssignmentsI18nKey.InvalidPathElement) : undefined}
            onChange={(value) => onChangeDraft({ costObject: value ?? '' })}
          />
          <Select
            id="quantity"
            labelProps={{ label: t(PolicyAssignmentsI18nKey.Quantity), required: true }}
            options={quantityOptions}
            value={draft.quantity}
            onChange={(quantity) => onChangeDraft({ quantity: quantity as PolicyQuantity })}
          />
          <div className="flex flex-col gap-y-2">
            <Label label={t(PolicyAssignmentsI18nKey.Limit)} required />
            <LimitRows limits={draft.limits} onChange={(limits) => onChangeDraft({ limits })} />
          </div>
          <Select
            id="kind"
            labelProps={{ label: t(PolicyAssignmentsI18nKey.Kind), required: true }}
            options={kindOptions}
            value={draft.kind}
            onChange={(kind) => onChangeDraft({ kind: kind as PolicyKind })}
          />
          <div className="flex flex-col gap-y-2">
            <Label label={t(PolicyAssignmentsI18nKey.Subject)} required />
            <SubjectControl subject={draft.subject} onChange={(subject) => onChangeDraft({ subject })} />
          </div>
        </div>
        {isDeploymentsStep && (
          <div className="flex flex-col gap-y-4">
            <RadioGroup
              id="deployments-mode"
              items={deploymentItems}
              value={draft.deployments.mode}
              orientation={RadioGroupOrientation.Column}
              aria-label={t(PolicyAssignmentsI18nKey.Deployments)}
              onChange={onChangeDeploymentsMode}
            />
            {draft.deployments.mode === DeploymentsMode.All ? (
              <AllModelsBanner count={modelNames.length} />
            ) : (
              <DeploymentsPicker
                names={modelNames}
                selected={draft.deployments.names}
                isLoading={isLoadingModels}
                onChange={onChangeDeploymentNames}
              />
            )}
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

export default CreatePolicyAssignmentModal;
