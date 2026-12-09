'use client';

import { FC } from 'react';

import CostObjectField from '@/src/components/Assets/Platform/PolicyAssignments/CostObjectField';
import DeploymentsField from '@/src/components/Assets/Platform/PolicyAssignments/DeploymentsField';
import InlineDeploymentsField from '@/src/components/Assets/Platform/PolicyAssignments/InlineDeploymentsField';
import LimitsField from '@/src/components/Assets/Platform/PolicyAssignments/LimitsField';
import { PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';

interface Props {
  draft: PolicyDraft;
  /** Picks the models in place instead of through a popup, for the create step. */
  isDeploymentsInline?: boolean;
  isDisabled?: boolean;
  onChange: (draft: PolicyDraft) => void;
}

/**
 * The fields of a budget policy a key owns: cost object, limits and the models covered. What the policy leaves to
 * an assignment (subject, source, ticket, expiry) and its fixed kind and quantity are not offered.
 */
const PolicyFields: FC<Props> = ({ draft, isDeploymentsInline = false, isDisabled, onChange }) => {
  const DeploymentsControl = isDeploymentsInline ? InlineDeploymentsField : DeploymentsField;

  return (
    <div className="flex flex-col gap-y-6">
      <CostObjectField
        value={draft.costObject}
        isDisabled={isDisabled}
        isEmptyErrorHidden
        containerClassName={STANDARD_CONTROL_WIDTH}
        onChange={(costObject) => onChange({ ...draft, costObject })}
      />
      <LimitsField
        limits={draft.limits}
        isDisabled={isDisabled}
        className={STANDARD_CONTROL_WIDTH}
        onChange={(limits) => onChange({ ...draft, limits })}
      />
      <DeploymentsControl
        deployments={draft.deployments}
        isDisabled={isDisabled}
        className={STANDARD_CONTROL_WIDTH}
        onChange={(deployments) => onChange({ ...draft, deployments })}
      />
    </div>
  );
};

export default PolicyFields;
