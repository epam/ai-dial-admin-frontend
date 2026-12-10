import { getIsAnalyticsEnabled } from '@/src/utils/env/get-analytics-toggle';
import { isValueTruthy } from '@/src/utils/types';

export const getIsCsvStreamingEnabled = (): boolean =>
  getIsAnalyticsEnabled() && isValueTruthy(process.env.ANALYTICS_CSV_STREAMING_ENABLED);
