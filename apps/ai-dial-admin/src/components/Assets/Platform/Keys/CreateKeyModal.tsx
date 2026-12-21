'use client';

import { Input, Popup, PopupSize, Step, StepStatus, Steps } from '@epam/ai-dial-ui-kit';

import PopupLoader from '@/src/components/Common/FormPopup/PopupLoader';
import { SelectionChangedEvent } from 'ag-grid-community';
import { useRouter } from 'next/navigation';
import { FC, useCallback, useEffect, useMemo, useState } from 'react';

import { createKey, getKeyBudgetOptions, getKeyRolesOptions } from '@/src/app/[lang]/platform-keys/actions';
import KeyBudgetControl from '@/src/components/Assets/Platform/Keys/KeyBudgetControl';
import { EMPTY_KEY_BUDGET_OPTIONS } from '@/src/components/Assets/Platform/Keys/constants';
import IdControl from '@/src/components/BaseControls/Id/Id';
import CopyButton from '@/src/components/Common/CopyButton/CopyButton';
import StepperModalButtons from '@/src/components/Common/StepperModalButtons/StepperModalButtons';
import { getStepStatusLabels } from '@/src/components/Common/Steps/utils';
import GridView from '@/src/components/Grid/GridView/GridView';
import { MULTI_ROW_SELECTION } from '@/src/constants/ag-grid';
import { BASE_COLUMNS } from '@/src/constants/grid-columns/grid-columns';
import {
  ButtonsI18nKey,
  EntityFieldsI18nKey,
  EntityPlaceholdersI18nKey,
  KeysI18nKey,
  TabsI18nKey,
} from '@/src/constants/i18n';
import { useKeysFolder } from '@/src/context/assets/KeysFolderContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useI18n } from '@/src/locales/client';
import { KeyBudgetOptions, KeyPolicyDraft } from '@/src/models/dial/key-budget';
import { DialKeyResource } from '@/src/models/dial/resource';
import { DialRole } from '@/src/models/dial/role';
import { ApplicationRoute } from '@/src/types/routes';
import { withSourceColumn } from '@/src/utils/config-entities/source-column';
import { getCreateEntityTitle } from '@/src/utils/entities/create-entity';
import { getRootFolder } from '@/src/utils/files/root-folder';
import { generateKey } from '@/src/utils/keys/generate-key';
import { isKeyBudgetDraftValid, isKeyBudgetRequired } from '@/src/utils/keys/budget';
import { getErrorNotification } from '@/src/utils/notification';
import { getUrnForEntity } from '@/src/utils/open-in-new-tab';

enum CreateStep {
  Details = 'details',
  Roles = 'roles',
  Budget = 'budget',
  Reveal = 'reveal',
}

interface Props {
  isOpen: boolean;
  names: string[];
  onClose: () => void;
}

/**
 * Four-step key creation modal, rendered as one popup with the ui-kit `Steps` indicator.
 *
 * Step 1 (Details): resource name (identifier) + project. Both are required by Core's
 * `validateProjectKey`, which rejects a blank `project` with a 400.
 * Step 2 (Roles): pick the roles this key grants its bearer. Core's `validateProjectKey`
 * also rejects a key with no role assigned, so at least one is required before Create.
 * Role selection mirrors `KeyRoles`/`AddEntitiesView`: a grid of chosen roles with a remove
 * action, and an Add button that opens `AddEntitiesGrid` (checkbox multi-select).
 * Step 3 (Budget): the budget policy the key owns — cost object, limits, models and "per model" — behind a
 * "Limit spending" switch. Create writes the policy `<costObject>/<name>-key` first, then the key bound to it.
 * Core requires a budget while the spending mode is `shadow` or `enforce` (a write without it is a 400) and
 * accepts none in `off`; the mode comes from `getKeyBudgetOptions`, so the switch is locked on exactly when Core
 * would refuse its absence.
 * Step 4 (Reveal): the generated key value with a copy button. Only visible here — Core
 * never returns `key` on subsequent GETs (`@JsonProperty(WRITE_ONLY)`). It is an informative last
 * step: the earlier steps are locked once the key exists and the footer offers only Close.
 *
 * This modal cannot go through `handleCreateAsset` because that helper always calls
 * `handleModalClose()` immediately on success, which would prevent the reveal step from
 * showing. Instead it calls `createKey` directly and manages the folder refresh itself.
 */
const CreateKeyModal: FC<Props> = ({ isOpen, names, onClose }) => {
  const t = useI18n();
  const router = useRouter();
  const { dispatch } = useSaveValidationContext();
  const { fetchFiles } = useKeysFolder();
  const { showNotification } = useNotification();

  const [step, setStep] = useState<CreateStep>(CreateStep.Details);
  const [asset, setAsset] = useState<DialKeyResource>({ name: '', project: '' } as unknown as DialKeyResource);
  const [roles, setRoles] = useState<DialRole[]>([]);
  const [selectedRoleNames, setSelectedRoleNames] = useState<string[]>([]);
  const [policy, setPolicy] = useState<KeyPolicyDraft | undefined>();
  const [budgetOptions, setBudgetOptions] = useState<KeyBudgetOptions>(EMPTY_KEY_BUDGET_OPTIONS);
  const [createdKeyValue, setCreatedKeyValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // True until the options of the current open arrive; set again on close so the next open starts loading.
  const [isBudgetLoading, setIsBudgetLoading] = useState(true);

  // Load the role option list once when the modal opens — same read the detail page uses, so the
  // picker offers exactly the roles Core validates a reference against.
  useEffect(() => {
    if (isOpen && roles.length === 0) {
      getKeyRolesOptions()
        .then(setRoles)
        .catch(() => setRoles([]));
    }
  }, [isOpen, roles.length]);

  // The budget options are read on every open: the spending mode can change between two uses of the modal.
  useEffect(() => {
    if (!isOpen) return;
    let isCancelled = false;
    const loadBudgetOptions = async () => {
      let options = EMPTY_KEY_BUDGET_OPTIONS;
      try {
        options = await getKeyBudgetOptions();
      } catch {
        // Keep the empty options: Core stays the authority on whether a budget was needed.
      }
      if (!isCancelled) {
        setBudgetOptions(options);
        setIsBudgetLoading(false);
      }
    };
    void loadBudgetOptions();
    return () => {
      isCancelled = true;
    };
  }, [isOpen]);

  // Reset validation whenever the step changes so the submit gate reflects the active step's fields.
  useEffect(() => {
    dispatch({ type: ValidationActionType.Reset });
    dispatch({ type: ValidationActionType.SetField, field: 'name', isValid: !!asset.name });
    dispatch({ type: ValidationActionType.SetField, field: 'project', isValid: !!asset.project });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const onChangeName = useCallback(({ name }: { name?: string }) => {
    setAsset((prev) => ({ ...prev, name: name || '' }));
  }, []);

  const onChangeProject = useCallback(
    (project?: string) => {
      setAsset((prev) => ({ ...prev, project: project || '' }));
      dispatch({ type: ValidationActionType.SetField, field: 'project', isValid: !!project });
    },
    [dispatch],
  );

  const onChangeOwner = useCallback((owner?: string) => {
    setAsset((prev) => ({ ...prev, owner: owner || undefined }));
  }, []);

  // The roles step mirrors `AddEntitiesGrid`'s grid: checkbox multi-select over the full role list,
  // with the same source column and `MULTI_ROW_SELECTION` options.
  const rolesColumnDefs = useMemo(() => withSourceColumn(BASE_COLUMNS, roles), [roles]);

  const onRolesSelectionChanged = useCallback((event: SelectionChangedEvent) => {
    const rows = event.api.getSelectedRows() as DialRole[];
    setSelectedRoleNames(rows.map((role) => role.name as string));
  }, []);

  const onCloseAndReset = useCallback(() => {
    const wasCreated = !!createdKeyValue;
    const createdName = asset.name;
    setStep(CreateStep.Details);
    setAsset({ name: '', project: '' } as unknown as DialKeyResource);
    setSelectedRoleNames([]);
    setPolicy(undefined);
    setIsBudgetLoading(true);
    setCreatedKeyValue('');
    onClose();
    // After a successful create, the reveal step's Close navigates to the new key's detail page —
    // same behavior as every other asset's create flow. Navigation runs after state reset so the
    // modal doesn't flicker with stale data during the route transition.
    if (wasCreated && createdName) {
      router.push(getUrnForEntity(ApplicationRoute.PlatformKeys, { name: createdName }));
    }
  }, [asset.name, createdKeyValue, onClose, router]);

  const onCreate = useCallback(() => {
    const generated = generateKey();
    setIsLoading(true);
    createKey({ ...asset, roles: selectedRoleNames, key: generated }, policy).then((res) => {
      setIsLoading(false);
      if (res.success) {
        setCreatedKeyValue(generated);
        setStep(CreateStep.Reveal);
        // `asset` is seeded as `{ name, project }` with no `folderId` — the list displays
        // `fetchedFoldersData['platform/']`, so refresh the view's root folder, not `undefined`.
        fetchFiles(`${getRootFolder(ApplicationRoute.PlatformKeys)}/`);
      } else {
        showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
      }
    });
  }, [asset, selectedRoleNames, policy, fetchFiles, showNotification]);

  const onChangeStep = useCallback((id: string) => setStep(id as CreateStep), []);

  const isDetailsValid = !!asset.name && !!asset.project;
  const isRolesValid = selectedRoleNames.length > 0;
  // The options only matter on the Budget step, so their fetch must not hold back Next on the earlier ones.
  const isBusy = isLoading || (step === CreateStep.Budget && isBudgetLoading);
  const isBudgetRequired = isKeyBudgetRequired(budgetOptions.mode);
  const isBudgetStepValid = isKeyBudgetDraftValid(policy, asset.name ?? '', isBudgetRequired);
  const isRevealStep = step === CreateStep.Reveal;

  const steps = useMemo<Step[]>(
    () => [
      {
        id: CreateStep.Details,
        name: t(TabsI18nKey.Properties),
        status: isDetailsValid ? StepStatus.VALID : undefined,
        disabled: isRevealStep,
      },
      {
        id: CreateStep.Roles,
        name: t(TabsI18nKey.Roles),
        status: isRolesValid ? StepStatus.VALID : undefined,
        disabled: isRevealStep,
      },
      {
        id: CreateStep.Budget,
        name: t(TabsI18nKey.Budget),
        status: isBudgetStepValid ? StepStatus.VALID : undefined,
        disabled: isRevealStep,
      },
      {
        id: CreateStep.Reveal,
        name: t(KeysI18nKey.KeyValueRevealTitle),
        status: isRevealStep ? StepStatus.VALID : undefined,
        disabled: !isRevealStep,
      },
    ],
    [t, isDetailsValid, isRolesValid, isBudgetStepValid, isRevealStep],
  );

  const title = getCreateEntityTitle(ApplicationRoute.PlatformKeys, t);

  return (
    <Popup open={isOpen} header={title} portalId="CreateKey" size={PopupSize.Md} onClose={onCloseAndReset}>
      <div className="flex flex-col py-4 px-6 overflow-auto gap-y-6 h-[540px] relative">
        <Steps
          steps={steps}
          currentStep={step}
          onChangeStep={onChangeStep}
          ariaLabel={title}
          statusLabels={getStepStatusLabels(t)}
        />
        <div className="flex-1 min-h-0 flex flex-col">
          {step === CreateStep.Details && (
            <div className="flex flex-col gap-y-8">
              <IdControl entity={asset} names={names} onChangeEntity={onChangeName} />
              <Input
                id="project"
                labelProps={{ label: t(EntityFieldsI18nKey.project), required: true }}
                placeholder={t(EntityPlaceholdersI18nKey.Project)}
                value={asset.project}
                onChange={onChangeProject}
                containerClassName="w-full"
              />
              <Input
                id="owner-contact"
                labelProps={{ label: t(EntityFieldsI18nKey.ownerContact) }}
                placeholder={t(EntityPlaceholdersI18nKey.OwnerContact)}
                value={asset.owner ?? ''}
                onChange={onChangeOwner}
                containerClassName="w-full"
              />
            </div>
          )}
          {step === CreateStep.Roles && (
            <div className="flex flex-col h-full min-h-0">
              <p className="text-secondary dial-small-paragraph-text mb-4">{t(KeysI18nKey.BearerRolesDescription)}</p>
              <GridView
                emptyDataProps={{ title: t(KeysI18nKey.NoRolesAvailable) }}
                columnDefs={rolesColumnDefs}
                rowData={roles}
                additionalGridOptions={{
                  ...MULTI_ROW_SELECTION,
                  onSelectionChanged: onRolesSelectionChanged,
                }}
              />
            </div>
          )}
          {step === CreateStep.Budget &&
            (isBusy ? (
              <PopupLoader />
            ) : (
              <KeyBudgetControl
                draft={policy}
                keyName={asset.name ?? ''}
                isRequired={isBudgetRequired}
                isDeploymentsInline
                onChange={setPolicy}
              />
            ))}
          {isRevealStep && (
            <div className="flex flex-col gap-4">
              <p className="body-2">{t(KeysI18nKey.KeyValueRevealDescription)}</p>
              <div className="flex items-center gap-2">
                <code className="body-2 font-mono break-all">{createdKeyValue}</code>
                <CopyButton valueLabel={t(KeysI18nKey.KeyValueRevealTitle)} value={createdKeyValue} />
              </div>
            </div>
          )}
        </div>
      </div>

      <StepperModalButtons
        steps={steps}
        currentStep={steps.find((item) => item.id === step)}
        finishButtonLabel={t(ButtonsI18nKey.Create)}
        isLastStepInformative
        isLoading={isBusy}
        onChangeStep={onChangeStep}
        onFinishClick={onCreate}
        onClose={onCloseAndReset}
      />
    </Popup>
  );
};

export default CreateKeyModal;
