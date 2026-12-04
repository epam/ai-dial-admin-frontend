import { createAnalyticsSDK, type DIAL_ANALYTICS_SDK } from '@epam/ai-dial-typescript-sdk';

import { coreFetch } from '@/src/server/core/sdk-client';

const sdkByHost = new Map<string, DIAL_ANALYTICS_SDK>();

const assertAbsoluteAnalyticsHost = (host: string): void => {
  let protocol: string | undefined;
  try {
    protocol = new URL(host).protocol;
  } catch {
    protocol = undefined;
  }

  if (protocol !== 'http:' && protocol !== 'https:') {
    throw new Error(`DIAL_ANALYTICS_API_URL must be an absolute http(s) URL, got "${host}"`);
  }
};

export const getAnalyticsSdk = (host = ''): DIAL_ANALYTICS_SDK => {
  let sdk = sdkByHost.get(host);
  if (!sdk) {
    assertAbsoluteAnalyticsHost(host);
    sdk = createAnalyticsSDK({ baseUrl: host, fetch: coreFetch });
    sdkByHost.set(host, sdk);
  }

  return sdk;
};
