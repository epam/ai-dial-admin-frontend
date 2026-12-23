import { cookies, headers } from 'next/headers';

import { analyticsDataApi } from '@/src/app/api/api';
import { USAGE_ENTITY, USAGE_PROJECT_FIELD, USAGE_USER_HASH_FIELD } from '@/src/components/Analytics/Usage/constants';
import { CallerSource } from '@/src/components/Analytics/Usage/models';
import { withEntitySchemaCache } from '@/src/server/analytics/entity-schema-cache';
import { errorObjLog } from '@/src/server/logger';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';

// A failed read counts by user or project: both are columns of the log every environment ships, and the hash
// alone would fold all key traffic into one caller.
export async function getCallerSource(): Promise<CallerSource> {
  try {
    const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
    const schemaRead = await withEntitySchemaCache(USAGE_ENTITY, token, () =>
      analyticsDataApi.getEntitySchema(USAGE_ENTITY, token),
    );

    if (!schemaRead.response) {
      return CallerSource.Principal;
    }

    const names = new Set(schemaRead.response.fields?.map(({ name }) => name));

    if (!names.has(USAGE_USER_HASH_FIELD)) {
      return CallerSource.None;
    }

    return names.has(USAGE_PROJECT_FIELD) ? CallerSource.Principal : CallerSource.Hash;
  } catch (e) {
    errorObjLog(e, 'Failed to read the usage log schema');
    return CallerSource.Principal;
  }
}
