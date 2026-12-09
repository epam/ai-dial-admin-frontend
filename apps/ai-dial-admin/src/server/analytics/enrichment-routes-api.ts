import { Token } from '@/src/models/auth';
import { EnrichmentRoute, EnrichmentRoutesSettingDto } from '@/src/models/analytics/enrichment-routes';
import { ServerActionResponse } from '@/src/models/server-action';
import { AnalyticsServiceApi } from '@/src/server/analytics/analytics-service-api';

const NOT_FOUND = 404;

const toRoutes = (result: ServerActionResponse<EnrichmentRoutesSettingDto>): ServerActionResponse<EnrichmentRoute[]> =>
  result.success && result.response
    ? { ...result, response: result.response.routes ?? [] }
    : { ...result, response: undefined };

export class EnrichmentRoutesApi extends AnalyticsServiceApi {
  async getRoutes(token: Token): Promise<ServerActionResponse<EnrichmentRoute[]>> {
    const read = await this.sdkAction<EnrichmentRoutesSettingDto>(token, (init) => this.sdk.getAppRoutes(init));

    return !read.success && read.status === NOT_FOUND ? { success: true } : toRoutes(read);
  }

  async putRoutes(routes: EnrichmentRoute[], token: Token): Promise<ServerActionResponse<EnrichmentRoute[]>> {
    return toRoutes(
      await this.sdkAction<EnrichmentRoutesSettingDto>(token, (init) =>
        this.sdk.replaceAppRoutes({ ...init, body: { routes } }),
      ),
    );
  }
}
