import { Token } from '@/src/models/auth';
import { SessionsSourceSetting, SessionsSourceSettingDto } from '@/src/models/analytics/sessions-source';
import { ServerActionResponse } from '@/src/models/server-action';
import { AnalyticsServiceApi } from '@/src/server/analytics/analytics-service-api';
import { settingFromDto, settingToDto } from '@/src/utils/analytics/sessions-source';

const NOT_FOUND = 404;

const toSetting = (
  result: ServerActionResponse<SessionsSourceSettingDto>,
): ServerActionResponse<SessionsSourceSetting> =>
  result.success && result.response
    ? { ...result, response: settingFromDto(result.response) }
    : { ...result, response: undefined };

export class SessionsSourceApi extends AnalyticsServiceApi {
  async getSetting(token: Token): Promise<ServerActionResponse<SessionsSourceSetting>> {
    const read = await this.sdkAction<SessionsSourceSettingDto>(token, (init) => this.sdk.getSessionsSource(init));

    return !read.success && read.status === NOT_FOUND ? { success: true } : toSetting(read);
  }

  async putSetting(setting: SessionsSourceSetting, token: Token): Promise<ServerActionResponse<SessionsSourceSetting>> {
    return toSetting(
      await this.sdkAction<SessionsSourceSettingDto>(token, (init) =>
        this.sdk.replaceSessionsSource({ ...init, body: settingToDto(setting) }),
      ),
    );
  }
}
