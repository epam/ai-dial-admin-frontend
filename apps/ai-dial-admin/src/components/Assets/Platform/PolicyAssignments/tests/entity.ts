import {
  DeploymentsMode,
  LimitWindow,
  SubjectKind,
} from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyKind, PolicyQuantity } from '@/src/models/dial/policy';

export const ENTITY: PolicyAssignmentEntity = {
  name: 'grant-1',
  costObject: 'team-a',
  quantity: PolicyQuantity.COST,
  kind: PolicyKind.BUDGET,
  limits: [{ window: LimitWindow.Month, amount: 100 }],
  subject: { kind: SubjectKind.Everyone, tags: [] },
  deployments: { mode: DeploymentsMode.All, names: [] },
  sharing: { isPerSubject: true, isPerObject: false },
};
