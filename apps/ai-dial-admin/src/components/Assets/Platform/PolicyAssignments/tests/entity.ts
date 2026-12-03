import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyKind, PolicyQuantity } from '@/src/models/dial/policy';
import { SubjectMode } from '@/src/components/Common/SubjectControl/constants';

export const ENTITY: PolicyAssignmentEntity = {
  name: 'grant-1',
  costObject: 'team-a',
  quantity: PolicyQuantity.COST,
  kind: PolicyKind.BUDGET,
  limits: [{ window: LimitWindow.Month, amount: 100 }],
  subject: { mode: SubjectMode.Everyone, tags: [] },
  deployments: { mode: DeploymentsMode.All, names: [] },
  sharing: { isPerSubject: true, isPerObject: false },
};
