'use client';

import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  Steps,
  ElementSize,
  GhostButton,
  GhostIconButton,
  Notification,
  NotificationType,
  NotificationVariant,
  OutlinedButton,
  Popup,
  PopupSize,
  PrimaryButton,
  StepStatus,
} from '@epam/ai-dial-ui-kit';
import { IconArrowNarrowLeft, IconArrowNarrowRight, IconChevronLeft, IconRefresh } from '@tabler/icons-react';
import { isEqual } from 'lodash';

import { getStepStatusLabels } from '@/src/components/Common/Steps/utils';
import Methods from '@/src/components/TestSuites/Methods/Methods';
import TemplateVariablesDoc from '@/src/components/TestSuites/RequestTemplate/components/TemplateVariablesDoc';
import RequestTemplate from '@/src/components/TestSuites/RequestTemplate/RequestTemplate';
import {
  getDefaultRequestTemplateFor,
  getDefaultRouteRequestTemplateFor,
} from '@/src/components/TestSuites/utils/method-groups';
import { ButtonsI18nKey, TestSuitesI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useSaveValidationContext } from '@/src/context/SaveValidationContext';
import { useI18n } from '@/src/locales/client';
import { DialRoute } from '@/src/models/dial/route';
import { Deployment } from '@/src/models/evaluation/deployment';
import { TestSuite } from '@/src/models/evaluation/test-suite';
import { JsonataVariable } from '@/src/models/jsonata';
import { EDIT_REQUEST_STEPS, EditRequestStep } from './constants';

export interface EditRequestWizardProps {
  testSuite: TestSuite;
  onChangeTestSuite: (testSuite: TestSuite) => void;
  selectedApplication: Deployment | null;
  selectedRoute?: DialRoute | null;
  isOpen?: boolean;
  /** True when opened from "Add" for a brand new request, rather than "Edit request" on an existing
   *  one — the Configuration step starts without a completed checkmark until the user visits it. */
  isNewRequest?: boolean;
  onClose?: () => void;
  takenColumnNames?: string[];
  jsonataVariables?: JsonataVariable[];
}

const EditRequestWizard: FC<EditRequestWizardProps> = ({
  testSuite,
  onChangeTestSuite,
  selectedApplication,
  selectedRoute,
  isOpen = false,
  isNewRequest = false,
  onClose,
  takenColumnNames,
  jsonataVariables,
}) => {
  const t = useI18n();
  const { isValid } = useSaveValidationContext();
  const [currentSuite, setCurrentSuite] = useState<TestSuite>(() => structuredClone(testSuite));
  const [currentStepId, setCurrentStepId] = useState<string>(EditRequestStep.Methods);
  const [hasVisitedConfiguration, setHasVisitedConfiguration] = useState(false);
  const [showVarReferences, setShowVarReferences] = useState(false);
  const [bodyResetSignal, setBodyResetSignal] = useState(0);
  // Tracks the previous isOpen so the reset below only fires on the closed->open transition,
  // not on every `testSuite` reference change while the wizard stays open (the parent recomputes
  // its request view on each render, which would otherwise wipe mid-session progress).
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setCurrentSuite(structuredClone(testSuite));
      setCurrentStepId(EditRequestStep.Methods);
      setHasVisitedConfiguration(false);
      setBodyResetSignal(0);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, testSuite]);

  const onChangeStep = useCallback((stepId: string) => {
    setCurrentStepId(stepId);
    if (stepId === EditRequestStep.Configuration) {
      setHasVisitedConfiguration(true);
    }
  }, []);

  const isMethodValid = !!currentSuite.endpointRef?.method && !!currentSuite.endpointRef?.relativeUrlPattern && isValid;
  const isConfigurationComplete = !isNewRequest || hasVisitedConfiguration;

  const steps = useMemo(
    () =>
      EDIT_REQUEST_STEPS(t).map((step) =>
        step.id === EditRequestStep.Methods
          ? { ...step, status: isMethodValid ? StepStatus.VALID : undefined }
          : { ...step, status: isConfigurationComplete ? StepStatus.VALID : undefined },
      ),
    [t, isMethodValid, isConfigurationComplete],
  );

  const defaultRequestTemplate = useMemo(() => {
    if (selectedRoute) {
      return getDefaultRouteRequestTemplateFor(selectedRoute, currentSuite.endpointRef);
    }
    return getDefaultRequestTemplateFor(selectedApplication, currentSuite.endpointRef);
  }, [selectedApplication, selectedRoute, currentSuite.endpointRef]);
  const isBodyEdited = !!defaultRequestTemplate && !isEqual(currentSuite.requestTemplate, defaultRequestTemplate);

  const onResetToDefault = useCallback(() => {
    setCurrentSuite((prev) => ({ ...prev, requestTemplate: defaultRequestTemplate }));
    setBodyResetSignal((signal) => signal + 1);
  }, [defaultRequestTemplate]);

  const handleSave = useCallback(() => {
    onChangeTestSuite(currentSuite);
    onClose?.();
  }, [currentSuite, onChangeTestSuite, onClose]);

  const isConfigurationStep = currentStepId === EditRequestStep.Configuration;

  const footer = (
    <div className="flex flex-row items-center justify-between gap-2 px-6 py-4">
      <div>
        {isConfigurationStep && (
          <GhostButton
            label={t(ButtonsI18nKey.Back)}
            onClick={() => onChangeStep(EditRequestStep.Methods)}
            iconBefore={<IconArrowNarrowLeft {...BASE_BUTTON_ICON_PROPS} />}
          />
        )}
      </div>

      <div className="flex flex-row items-center gap-4">
        {isConfigurationStep && isBodyEdited && (
          <GhostButton
            label={t(ButtonsI18nKey.ResetToDefault)}
            onClick={onResetToDefault}
            iconBefore={<IconRefresh {...BASE_BUTTON_ICON_PROPS} />}
          />
        )}

        <div className="flex gap-2">
          <OutlinedButton label={t(ButtonsI18nKey.Cancel)} onClick={onClose} />
          {isConfigurationStep ? (
            <PrimaryButton label={t(ButtonsI18nKey.Save)} onClick={handleSave} disabled={!isMethodValid} />
          ) : (
            <PrimaryButton
              label={t(ButtonsI18nKey.Next)}
              onClick={() => onChangeStep(EditRequestStep.Configuration)}
              iconAfter={<IconArrowNarrowRight {...BASE_BUTTON_ICON_PROPS} />}
              disabled={!isMethodValid}
            />
          )}
        </div>
      </div>
    </div>
  );

  const PopupHeader = useCallback(() => {
    if (!showVarReferences) return t(TestSuitesI18nKey.EditRequest);
    return (
      <div className="flex gap-4 items-center">
        <GhostIconButton
          icon={<IconChevronLeft />}
          size={ElementSize.Small}
          onClick={() => setShowVarReferences(false)}
        />

        <span className="text-primary dial-body-text">{t(TestSuitesI18nKey.TemplateVariablesViewDoc)}</span>
      </div>
    );
  }, [showVarReferences, t]);

  return (
    <Popup
      portalId="EditRequestWizard"
      header={<PopupHeader />}
      ariaLabel={t(TestSuitesI18nKey.EditRequest)}
      open={isOpen}
      onClose={onClose}
      size={PopupSize.Lg}
      className="min-h-[800px]"
      footer={showVarReferences ? null : footer}
    >
      <div className="flex flex-col py-4 px-6 gap-y-6 overflow-hidden h-[670px] relative">
        <Steps
          steps={steps}
          currentStep={currentStepId}
          onChangeStep={onChangeStep}
          ariaLabel={t(TestSuitesI18nKey.EditRequest)}
          statusLabels={getStepStatusLabels(t)}
        />

        <div className="grow overflow-hidden">
          {currentStepId === EditRequestStep.Methods && (
            <Methods
              selectedTarget={selectedApplication}
              selectedRoute={selectedRoute}
              testSuite={currentSuite}
              onChange={setCurrentSuite}
              takenColumnNames={takenColumnNames}
            >
              <Notification
                type={NotificationType.SectionMessage}
                message={t(TestSuitesI18nKey.MethodChangeWarning)}
                variant={NotificationVariant.Warning}
              />
            </Methods>
          )}

          {isConfigurationStep && (
            <RequestTemplate
              testSuite={currentSuite}
              onChangeTestSuite={setCurrentSuite}
              onShowVariableDocsClick={() => setShowVarReferences(true)}
              jsonataVariables={jsonataVariables}
              resetSignal={bodyResetSignal}
            />
          )}
        </div>

        {showVarReferences && (
          <div className="absolute size-full left-0 top-0 bg-layer-sunken">
            <TemplateVariablesDoc />
          </div>
        )}
      </div>
    </Popup>
  );
};

export default EditRequestWizard;
