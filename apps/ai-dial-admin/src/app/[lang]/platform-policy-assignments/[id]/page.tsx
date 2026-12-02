import { notFound } from 'next/navigation';

import {
  PolicyAssignmentEtags,
  PolicyAssignmentEntity,
} from '@/src/components/Assets/Platform/PolicyAssignments/models';
import PolicyAssignmentAssetView from '@/src/components/Assets/Platform/PolicyAssignments/View';
import { DEFAULT_ETAG } from '@/src/constants/api-headers';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';
import { errorObjLog } from '@/src/server/logger';
import { getPolicyAssignment } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Page(params: { params: Promise<{ id: string }> }) {
  let entity: PolicyAssignmentEntity | null = null;
  let etags: PolicyAssignmentEtags = {};

  try {
    const { id } = await params.params;
    const res = await getPolicyAssignment(decodeURIComponent(id), DEFAULT_ETAG);
    entity = res?.success ? (res.response?.entity ?? null) : null;
    etags = res?.success ? (res.response?.etags ?? {}) : {};
  } catch (e) {
    errorObjLog(e, 'Failed to fetch policy assignment data');
  }

  if (entity == null) {
    notFound();
  }

  return (
    <SaveValidationContextProvider>
      <PolicyAssignmentAssetView etags={etags} originalEntity={entity} />
    </SaveValidationContextProvider>
  );
}
