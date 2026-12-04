import { Token } from '@/src/models/auth';
import { Dashboard, DashboardList, DashboardRequest } from '@/src/models/analytics/dashboard';
import { ServerActionResponse } from '@/src/models/server-action';
import { unreadableBody } from '@/src/server/analytics/analytics-data-api';
import { AnalyticsServiceApi, toUncheckedBody } from '@/src/server/analytics/analytics-service-api';

export class DashboardsApi extends AnalyticsServiceApi {
  async listDashboards(token: Token): Promise<ServerActionResponse<DashboardList>> {
    const res: ServerActionResponse = await this.sdkAction(token, (init) => this.sdk.listDashboards(init));
    if (!res.success) return res;

    const list = res.response as DashboardList | undefined;
    return Array.isArray(list?.dashboards) ? { ...res, response: list } : unreadableBody(res);
  }

  async getDashboard(id: string, token: Token): Promise<ServerActionResponse<Dashboard>> {
    const res = await this.sdkAction<Dashboard>(token, (init) => this.sdk.getDashboard(encodeURIComponent(id), init));
    return res.success && !res.response ? unreadableBody(res) : res;
  }

  createDashboard(request: DashboardRequest, token: Token): Promise<ServerActionResponse<Dashboard>> {
    return this.sdkAction(token, (init) => this.sdk.createDashboard({ ...init, body: toUncheckedBody(request) }));
  }

  replaceDashboard(
    id: string,
    request: DashboardRequest,
    generation: number,
    token: Token,
  ): Promise<ServerActionResponse<Dashboard>> {
    return this.sdkAction(token, (init) =>
      this.sdk.replaceDashboard(encodeURIComponent(id), { ...init, body: toUncheckedBody({ ...request, generation }) }),
    );
  }

  deleteDashboard(id: string, token: Token): Promise<ServerActionResponse> {
    return this.sdkDelete(token, (init) => this.sdk.deleteDashboard(encodeURIComponent(id), init));
  }
}
