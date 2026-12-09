import { SharingDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { PolicyKind, PolicyQuantity } from '@/src/models/dial/policy';

export enum PolicyCreateStep {
  Properties = 'properties',
  Deployments = 'deployments',
}

export enum LimitWindow {
  Month = 'month',
  Day = 'day',
}

export enum DeploymentsMode {
  All = 'all',
  Specific = 'specific',
  Package = 'package',
  /** A stored `object` the control cannot express (packages mixed with names, several packages); kept as stored. */
  Unsupported = 'unsupported',
}

/** One limit per person, as before sharing was a choice. */
export const DEFAULT_SHARING: SharingDraft = { isPerSubject: true, isPerObject: false };

/** The windows Core accepts, in display order; the Limit control is derived from this list. */
export const LIMIT_WINDOWS: LimitWindow[] = [LimitWindow.Month, LimitWindow.Day];

/** Core accepts only `cost` for a budget and for a cap; the enum stays complete in the model. */
export const QUANTITY_OPTIONS: PolicyQuantity[] = [PolicyQuantity.COST];
export const KIND_OPTIONS: PolicyKind[] = [PolicyKind.BUDGET, PolicyKind.CAP];

/** The "no host" option of Attached to. A budget name is one path element, so it can never equal this. */
export const NO_HOST = '/';

export const KIND_LABEL_KEYS: Record<PolicyKind, PolicyAssignmentsI18nKey> = {
  [PolicyKind.BUDGET]: PolicyAssignmentsI18nKey.KindBudget,
  [PolicyKind.CAP]: PolicyAssignmentsI18nKey.KindCap,
};

/** A new policy's priority when the cost object holds no budget yet, and the gap left between priorities. */
export const DEFAULT_PRIORITY = 10;
export const PRIORITY_STEP = 10;

export const DEPLOYMENTS_GRID_HEIGHT = 475;
