import { notFound } from 'next/navigation';

import InferencePackageView from '@/src/components/Assets/Platform/InferencePackages/View';
import Page403 from '@/src/components/Page403/Page403';
import { DEFAULT_ETAG } from '@/src/constants/api-headers';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';
import { DialPackageResource } from '@/src/models/dial/resource';
import { errorObjLog } from '@/src/server/logger';
import { getPackage } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Page(params: { params: Promise<{ id: string }> }) {
  let entity: DialPackageResource | null = null;
  let etag = DEFAULT_ETAG;

  try {
    const { id } = await params.params;
    const result = await getPackage(decodeURIComponent(id), DEFAULT_ETAG);

    if (result.success && result.response && typeof result.response._metadata?.name === 'string') {
      entity = result.response;
      etag = result.etag || DEFAULT_ETAG;
    } else if (!result.success && (result.status === 401 || result.status === 403)) {
      return <Page403 />;
    }
  } catch (e) {
    errorObjLog(e, 'Failed to fetch inference package data');
  }

  if (entity == null) {
    notFound();
  }

  return (
    <SaveValidationContextProvider>
      <InferencePackageView etag={etag} originalEntity={entity} />
    </SaveValidationContextProvider>
  );
}
