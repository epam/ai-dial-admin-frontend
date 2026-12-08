import { ConsumerKind } from '@/src/components/Analytics/Usage/Packages/models';
import { AnalyticsPackagesI18nKey } from '@/src/constants/i18n';

export const CONSUMER_KINDS = Object.values(ConsumerKind);

export const CONSUMER_LABEL_KEY: Record<ConsumerKind, AnalyticsPackagesI18nKey> = {
  [ConsumerKind.People]: AnalyticsPackagesI18nKey.ConsumerPeople,
  [ConsumerKind.Apps]: AnalyticsPackagesI18nKey.ConsumerApps,
};
