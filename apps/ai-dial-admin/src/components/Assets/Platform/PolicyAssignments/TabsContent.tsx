'use client';

import { Input, Label, Notification, NotificationType, NotificationVariant, Select } from '@epam/ai-dial-ui-kit';
import { FC } from 'react';

import Deployments from '@/src/components/Assets/Platform/PolicyAssignments/Deployments';
import LimitRows from '@/src/components/Assets/Platform/PolicyAssignments/LimitRows';
import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import PolicyAssignmentProperties from '@/src/components/Assets/Platform/PolicyAssignments/Properties';
import SubjectControl from '@/src/components/Assets/Platform/PolicyAssignments/SubjectControl';
import ResourceInfoHeader from '@/src/components/Assets/Resources/ResourceInfoHeader';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { isPolicyPathElementValid } from '@/src/utils/policies/path';

interface Props {
  entity: PolicyAssignmentEntity;
  onChange: (entity: PolicyAssignmentEntity) => void;
}

/**
 * One page, no tabs: every part of the assignment is a section, so nothing the budget depends on is hidden behind
 * another view. Quantity and kind are read-only because Core accepts one value of each.
 */
const TabsContent: FC<Props> = ({ entity, onChange }) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const isShared = !!entity.isPolicyShared;
  const costObject = entity.costObject;
  const isCostObjectInvalid = !costObject || !isPolicyPathElementValid(costObject);

  return (
    <div className="flex flex-col gap-y-6">
      <ResourceInfoHeader entity={entity} />
      {isShared && (
        <Notification
          type={NotificationType.SectionMessage}
          variant={NotificationVariant.Warning}
          message={t(PolicyAssignmentsI18nKey.PolicyShared)}
        />
      )}
      <Input
        id="costObject"
        labelProps={{ label: t(PolicyAssignmentsI18nKey.CostObject), required: true }}
        containerClassName={STANDARD_CONTROL_WIDTH}
        value={costObject}
        disabled={isReadOnlyAdmin}
        invalid={isCostObjectInvalid}
        error={isCostObjectInvalid ? t(PolicyAssignmentsI18nKey.InvalidPathElement) : undefined}
        onChange={(value) => onChange({ ...entity, costObject: value ?? '' })}
      />
      <Select
        id="quantity"
        labelProps={{ label: t(PolicyAssignmentsI18nKey.Quantity), required: true }}
        className={STANDARD_CONTROL_WIDTH}
        options={[{ value: entity.quantity, label: t(PolicyAssignmentsI18nKey.QuantityCost) }]}
        value={entity.quantity}
        disabled
      />
      <div className={`flex flex-col gap-y-2 ${STANDARD_CONTROL_WIDTH}`}>
        <Label label={t(PolicyAssignmentsI18nKey.Limit)} required />
        <LimitRows
          limits={entity.limits}
          isDisabled={isShared}
          onChange={(limits) => onChange({ ...entity, limits })}
        />
      </div>
      <Select
        id="kind"
        labelProps={{ label: t(PolicyAssignmentsI18nKey.Kind), required: true }}
        className={STANDARD_CONTROL_WIDTH}
        options={[{ value: entity.kind, label: t(PolicyAssignmentsI18nKey.KindBudget) }]}
        value={entity.kind}
        disabled
      />
      <div className="flex flex-col gap-y-2">
        <Label label={t(PolicyAssignmentsI18nKey.Subject)} required />
        <SubjectControl
          subject={entity.subject}
          isValidationShown
          onChange={(subject) => onChange({ ...entity, subject })}
        />
      </div>
      <div className={`flex flex-col gap-y-2 ${STANDARD_CONTROL_WIDTH}`}>
        <Label label={t(PolicyAssignmentsI18nKey.Deployments)} required />
        <Deployments
          deployments={entity.deployments}
          isDisabled={isShared}
          onChange={(deployments) => onChange({ ...entity, deployments })}
        />
      </div>
      <PolicyAssignmentProperties entity={entity} onChange={onChange} />
    </div>
  );
};

export default TabsContent;
