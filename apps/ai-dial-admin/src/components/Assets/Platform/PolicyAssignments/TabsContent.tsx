'use client';

import { Input, Label, Notification, NotificationType, NotificationVariant, Select } from '@epam/ai-dial-ui-kit';
import { FC } from 'react';

import CapHint from '@/src/components/Assets/Platform/PolicyAssignments/CapHint';
import { DeploymentsMode, KIND_LABEL_KEYS } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import CostObjectField from '@/src/components/Assets/Platform/PolicyAssignments/CostObjectField';
import DeploymentsField from '@/src/components/Assets/Platform/PolicyAssignments/DeploymentsField';
import LimitsField from '@/src/components/Assets/Platform/PolicyAssignments/LimitsField';
import { PolicyAssignmentEntity, SharingDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import PolicyAssignmentProperties from '@/src/components/Assets/Platform/PolicyAssignments/Properties';
import Sharing from '@/src/components/Assets/Platform/PolicyAssignments/Sharing';
import SubjectControl from '@/src/components/Common/SubjectControl/SubjectControl';
import ResourceInfoHeader from '@/src/components/Assets/Resources/ResourceInfoHeader';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { PolicyKind } from '@/src/models/dial/policy';

interface Props {
  entity: PolicyAssignmentEntity;
  /** Sharing as stored, so the view can warn that changing it restarts the count. */
  loadedSharing?: SharingDraft;
  onChange: (entity: PolicyAssignmentEntity) => void;
}

/**
 * One page, no tabs: every part of the assignment is a section, so nothing the budget depends on is hidden behind
 * another view. Quantity is read-only because Core accepts one value, and kind because Core refuses to change the kind
 * of a stored policy. An attached cap is fixed to its budget and so to the cost object the budget lives in.
 */
const TabsContent: FC<Props> = ({ entity, loadedSharing, onChange }) => {
  const t = useI18n();
  const isShared = !!entity.isPolicyShared;
  const isCap = entity.kind === PolicyKind.CAP;
  const isAttachedCap = isCap && !!entity.attachedTo;

  return (
    <div className="flex flex-col">
      <ResourceInfoHeader entity={entity} />
      <div className="detail-body flex flex-col gap-y-6">
        {isShared && (
          <Notification
            type={NotificationType.SectionMessage}
            variant={NotificationVariant.Warning}
            message={t(PolicyAssignmentsI18nKey.PolicyShared)}
          />
        )}
        <CostObjectField
          value={entity.costObject}
          isDisabled={isAttachedCap}
          containerClassName={STANDARD_CONTROL_WIDTH}
          onChange={(costObject) => onChange({ ...entity, costObject })}
        />
        <Select
          id="quantity"
          labelProps={{ label: t(PolicyAssignmentsI18nKey.Quantity), required: true }}
          className={STANDARD_CONTROL_WIDTH}
          options={[{ value: entity.quantity, label: t(PolicyAssignmentsI18nKey.QuantityCost) }]}
          value={entity.quantity}
          disabled
        />
        <LimitsField
          limits={entity.limits}
          isDisabled={isShared}
          className={STANDARD_CONTROL_WIDTH}
          onChange={(limits) => onChange({ ...entity, limits })}
        />
        <Select
          id="kind"
          labelProps={{ label: t(PolicyAssignmentsI18nKey.Kind), required: true }}
          className={STANDARD_CONTROL_WIDTH}
          options={[{ value: entity.kind, label: t(KIND_LABEL_KEYS[entity.kind]) }]}
          value={entity.kind}
          disabled
        />
        {isAttachedCap && (
          <Input
            id="attachedTo"
            labelProps={{ label: t(PolicyAssignmentsI18nKey.AttachedTo) }}
            containerClassName={STANDARD_CONTROL_WIDTH}
            value={entity.attachedTo}
            disabled
          />
        )}
        {isCap && <CapHint />}
        <div className="flex flex-col gap-y-2">
          <Label label={t(PolicyAssignmentsI18nKey.Subject)} required />
          <SubjectControl
            subject={entity.subject}
            isValidationShown
            onChange={(subject) => onChange({ ...entity, subject })}
          />
        </div>
        <DeploymentsField
          deployments={entity.deployments}
          isDisabled={isShared}
          className={STANDARD_CONTROL_WIDTH}
          onChange={(deployments) => onChange({ ...entity, deployments })}
        />
        <div className={`flex flex-col gap-y-2 ${STANDARD_CONTROL_WIDTH}`}>
          <Label label={t(PolicyAssignmentsI18nKey.Sharing)} />
          <Sharing
            sharing={entity.sharing}
            isAllModels={entity.deployments.mode === DeploymentsMode.All}
            loaded={loadedSharing}
            isDisabled={isShared}
            onChange={(sharing) => onChange({ ...entity, sharing })}
          />
        </div>
        <PolicyAssignmentProperties entity={entity} onChange={onChange} />
      </div>
    </div>
  );
};

export default TabsContent;
