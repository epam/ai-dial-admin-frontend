import { DialActivity } from '@/src/models/activity-audit';
import { Token } from '@/src/models/auth';
import { AuditPageData, FilterDto, SortDto } from '@/src/models/request';
import { ServerActionResponse } from '@/src/models/server-action';
import { ActivityAuditEntity } from '@/src/types/activity-audit';
import { AnalyticsServiceApi, toUncheckedBody } from '@/src/server/analytics/analytics-service-api';

// The analytics service exposes its routes under a bare `v1/` prefix, unlike the admin and
// deployment-manager backends' `api/v1/` — see `analytics-data-api.ts`, which uses the same prefix.
export const ANALYTICS_API = 'v1';
export const ANALYTICS_ACTIVITIES_URL = `${ANALYTICS_API}/activities`;

export class AnalyticsAuditApi extends AnalyticsServiceApi {
  getActivitiesList(
    pageSize: number,
    pageNumber: number,
    token: Token,
    sorts: SortDto[],
    filters: FilterDto[],
  ): Promise<AuditPageData<DialActivity> | null> {
    return this.sdkGet(token, (init) =>
      this.sdk.listActivities({ ...init, body: toUncheckedBody({ pageSize, pageNumber, sorts, filters }) }),
    );
  }

  // Answers with the error the service gave, which `getActivitiesList` drops.
  getActivitiesListAction(
    pageSize: number,
    pageNumber: number,
    token: Token,
    sorts: SortDto[],
    filters: FilterDto[],
  ): Promise<ServerActionResponse<AuditPageData<DialActivity>>> {
    return this.sdkAction(token, (init) =>
      this.sdk.listActivities({ ...init, body: toUncheckedBody({ pageSize, pageNumber, sorts, filters }) }),
    );
  }

  getActivityById(id: string, token: Token): Promise<ServerActionResponse<DialActivity>> {
    return this.sdkAction(token, (init) => this.sdk.getActivity(id, init));
  }

  getRevisionDetails(url: string, token: Token): Promise<ActivityAuditEntity | null> {
    return this.get(`${ANALYTICS_API}${url}`, token);
  }
}
