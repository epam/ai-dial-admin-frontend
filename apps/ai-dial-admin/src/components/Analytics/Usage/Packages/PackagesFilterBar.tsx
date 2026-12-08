'use client';

import { FC, useCallback, useMemo } from 'react';

import { GhostButton } from '@epam/ai-dial-ui-kit';
import { IconPlus } from '@tabler/icons-react';

import {
  FilterOption,
  FilterOptions,
  Harness,
  PackagesFilterDraft,
  PackagesFilterField,
  PackagesFilters,
} from '@/src/components/Analytics/Usage/Packages/models';
import PackagesFilterControl from '@/src/components/Analytics/Usage/Packages/PackagesFilterControl';
import FilterChip from '@/src/components/Common/FilterEditor/FilterChip';
import { AnalyticsPackagesI18nKey, QueryChipsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';

const SHOWN_VALUES = 2;

const FIELD_LABEL_KEY: Record<PackagesFilterField, AnalyticsPackagesI18nKey> = {
  [PackagesFilterField.CostObject]: AnalyticsPackagesI18nKey.FilterCostObject,
  [PackagesFilterField.Budget]: AnalyticsPackagesI18nKey.FilterBudget,
  [PackagesFilterField.Harness]: AnalyticsPackagesI18nKey.FilterHarness,
  [PackagesFilterField.Model]: AnalyticsPackagesI18nKey.FilterModel,
};

const HARNESS_LABEL_KEY: Record<Harness, AnalyticsPackagesI18nKey> = {
  [Harness.Chat]: AnalyticsPackagesI18nKey.HarnessChat,
  [Harness.ClaudeCode]: AnalyticsPackagesI18nKey.HarnessClaudeCode,
  [Harness.ClaudeDesktop]: AnalyticsPackagesI18nKey.HarnessClaudeDesktop,
  [Harness.Codex]: AnalyticsPackagesI18nKey.HarnessCodex,
  [Harness.OpenCode]: AnalyticsPackagesI18nKey.HarnessOpenCode,
  [Harness.DialCli]: AnalyticsPackagesI18nKey.HarnessDialCli,
  [Harness.OtherApp]: AnalyticsPackagesI18nKey.HarnessOtherApp,
  [Harness.OtherTool]: AnalyticsPackagesI18nKey.HarnessOtherTool,
};

const isHarness = (value: string): value is Harness => Object.values<string>(Harness).includes(value);

const FIELDS = Object.values(PackagesFilterField);

interface Props {
  options: FilterOptions;
  filters: PackagesFilters;
  onChange: (filters: PackagesFilters) => void;
}

const PackagesFilterBar: FC<Props> = ({ options, filters, onChange }) => {
  const t = useI18n();

  const labeled = useMemo(
    (): FilterOptions => ({
      ...options,
      [PackagesFilterField.Harness]: options[PackagesFilterField.Harness].map((option) => ({
        ...option,
        label: isHarness(option.value) ? t(HARNESS_LABEL_KEY[option.value]) : option.label,
      })),
    }),
    [options, t],
  );

  const fieldOption = useCallback(
    (field: PackagesFilterField): FilterOption => ({ value: field, label: t(FIELD_LABEL_KEY[field]) }),
    [t],
  );

  const activeFields = useMemo(() => FIELDS.filter((field) => filters[field].length > 0), [filters]);
  const freeFields = useMemo(() => FIELDS.filter((field) => filters[field].length === 0), [filters]);

  const drafts = useMemo(
    () => activeFields.map((field): PackagesFilterDraft => ({ field, values: filters[field] })),
    [activeFields, filters],
  );
  const newDraft = useMemo(
    (): PackagesFilterDraft | null => (freeFields.length > 0 ? { field: freeFields[0], values: [] } : null),
    [freeFields],
  );

  const onCommit = useCallback(
    (draft: PackagesFilterDraft) => onChange({ ...filters, [draft.field]: draft.values }),
    [filters, onChange],
  );
  const onRemove = useCallback(
    (field: PackagesFilterField) => onChange({ ...filters, [field]: [] }),
    [filters, onChange],
  );

  const chipText = (draft: PackagesFilterDraft): string => {
    const labelOf = new Map(labeled[draft.field].map((option) => [option.value, option.label]));
    const shown = draft.values.slice(0, SHOWN_VALUES).map((value) => labelOf.get(value) ?? value);
    const rest = draft.values.length - shown.length;
    const params = { field: t(FIELD_LABEL_KEY[draft.field]), values: shown.join(', '), rest };
    return rest > 0
      ? t(AnalyticsPackagesI18nKey.FilterChipMore, params)
      : t(AnalyticsPackagesI18nKey.FilterChip, params);
  };

  return (
    <>
      {drafts.map((draft) => (
        <PackagesFilterControl
          key={draft.field}
          initial={draft}
          fieldOptions={[fieldOption(draft.field)]}
          options={labeled}
          onCommit={onCommit}
        >
          <FilterChip onRemove={() => onRemove(draft.field)}>
            <span className="max-w-[260px] truncate">{chipText(draft)}</span>
          </FilterChip>
        </PackagesFilterControl>
      ))}
      {newDraft && (
        <PackagesFilterControl
          initial={newDraft}
          fieldOptions={freeFields.map(fieldOption)}
          options={labeled}
          onCommit={onCommit}
        >
          <GhostButton
            label={t(QueryChipsI18nKey.AddFilter)}
            iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
          />
        </PackagesFilterControl>
      )}
    </>
  );
};

export default PackagesFilterBar;
