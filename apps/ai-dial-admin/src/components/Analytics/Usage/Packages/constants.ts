import { ConsumerKind, Harness, QuerySplit, SpendSplit } from '@/src/components/Analytics/Usage/Packages/models';
import { AnalyticsPackagesI18nKey } from '@/src/constants/i18n';

export const CONSUMER_KINDS = Object.values(ConsumerKind);

export const SPEND_SPLITS = Object.values(SpendSplit);

export const QUERY_SPLITS = SPEND_SPLITS.filter((split): split is QuerySplit => split !== SpendSplit.Cost);

export const REST_GROUP = 'rest';

export const COST_GROUP = 'cost';

export const SPLIT_TOP_GROUPS = 5;

export const CONSUMER_LABEL_KEY: Record<ConsumerKind, AnalyticsPackagesI18nKey> = {
  [ConsumerKind.People]: AnalyticsPackagesI18nKey.ConsumerPeople,
  [ConsumerKind.Apps]: AnalyticsPackagesI18nKey.ConsumerApps,
};

export const HARNESS_LABEL_KEY: Record<Harness, AnalyticsPackagesI18nKey> = {
  [Harness.Chat]: AnalyticsPackagesI18nKey.HarnessChat,
  [Harness.ClaudeCode]: AnalyticsPackagesI18nKey.HarnessClaudeCode,
  [Harness.ClaudeDesktop]: AnalyticsPackagesI18nKey.HarnessClaudeDesktop,
  [Harness.Codex]: AnalyticsPackagesI18nKey.HarnessCodex,
  [Harness.OpenCode]: AnalyticsPackagesI18nKey.HarnessOpenCode,
  [Harness.DialCli]: AnalyticsPackagesI18nKey.HarnessDialCli,
  [Harness.OtherApp]: AnalyticsPackagesI18nKey.HarnessOtherApp,
  [Harness.OtherTool]: AnalyticsPackagesI18nKey.HarnessOtherTool,
};

export const SPLIT_LABEL_KEY: Record<SpendSplit, AnalyticsPackagesI18nKey> = {
  [SpendSplit.Cost]: AnalyticsPackagesI18nKey.SplitCost,
  [SpendSplit.Kind]: AnalyticsPackagesI18nKey.SplitKind,
  [SpendSplit.Harness]: AnalyticsPackagesI18nKey.SplitHarness,
  [SpendSplit.Model]: AnalyticsPackagesI18nKey.SplitModel,
};
