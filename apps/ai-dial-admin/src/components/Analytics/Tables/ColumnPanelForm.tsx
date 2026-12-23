'use client';

import { FC } from 'react';

import {
  Badge,
  ErrorText,
  Input,
  Label,
  Select,
  Switch,
  Textarea,
  TextareaResize,
  Tooltip,
} from '@epam/ai-dial-ui-kit';
import { IconLock } from '@tabler/icons-react';

import EnumValuesList from '@/src/components/Analytics/Tables/EnumValuesList';
import { ColumnPanelMode } from '@/src/components/Analytics/Tables/models';
import { useEnumEntries } from '@/src/components/Analytics/Tables/use-enum-entries';
import { isNullableLockedType } from '@/src/components/Analytics/Tables/utils';
import { COLUMN_TYPE_OPTIONS, ELEMENT_TYPE_OPTIONS } from '@/src/constants/analytics/tables';
import { AnalyticsTableAccessI18nKey, AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { ColumnRow, ColumnRowError } from '@/src/models/analytics/tables-ui';

interface Props {
  mode: ColumnPanelMode;
  row: ColumnRow;
  errors: ColumnRowError;
  enumEntries: ReturnType<typeof useEnumEntries>;
  enumErrors: (string | undefined)[];
  isNameLocked: boolean;
  keyedByEnrichment?: string;
  isSensitiveDisabled: boolean;
  isSensitiveLocked: boolean;
  onChange: (patch: Partial<ColumnRow>) => void;
  onTypeChange: (type: AnalyticsFieldType) => void;
}

const ColumnPanelForm: FC<Props> = ({
  mode,
  row,
  errors,
  enumEntries,
  enumErrors,
  isNameLocked,
  keyedByEnrichment,
  isSensitiveDisabled,
  isSensitiveLocked,
  onChange,
  onTypeChange,
}) => {
  const t = useI18n();
  const isAdd = mode === ColumnPanelMode.Add;
  const isNullableLocked = isNullableLockedType(row.type);
  const nameError = errors.source_name || errors.name;

  const getSensitiveCaption = (): string | undefined => {
    if (isSensitiveDisabled) return t(AnalyticsTablesI18nKey.ScanColumnNotSensitive);
    if (isSensitiveLocked) return t(AnalyticsTableAccessI18nKey.SensitiveLocked);
  };

  return (
    <div className="flex flex-col gap-4">
      <Input
        id="column-panel-name"
        labelProps={{ label: t(AnalyticsTablesI18nKey.ColumnName), required: true }}
        value={row.name}
        disabled={isNameLocked}
        error={nameError}
        invalid={Boolean(nameError)}
        caption={
          keyedByEnrichment
            ? t(AnalyticsTablesI18nKey.ColumnKeysEnrichment, { enrichment: keyedByEnrichment })
            : undefined
        }
        onChange={(value) => onChange(isAdd ? { source_name: value ?? '', name: value ?? '' } : { name: value ?? '' })}
      />
      <Input
        id="column-panel-display-name"
        labelProps={{ label: t(AnalyticsTablesI18nKey.DisplayName) }}
        placeholder={t(AnalyticsTablesI18nKey.DisplayNamePlaceholder)}
        value={row.display_name}
        error={errors.display_name}
        invalid={Boolean(errors.display_name)}
        onChange={(value) => onChange({ display_name: value ?? '' })}
      />
      <Textarea
        id="column-panel-description"
        labelProps={{ label: t(AnalyticsTablesI18nKey.Description) }}
        value={row.description}
        resize={TextareaResize.Vertical}
        rows={4}
        error={errors.description}
        invalid={Boolean(errors.description)}
        onChange={(value) => onChange({ description: value })}
      />
      <Select
        id="column-panel-type"
        labelProps={{ label: t(AnalyticsTablesI18nKey.Type) }}
        options={COLUMN_TYPE_OPTIONS}
        value={row.type}
        disabled={!isAdd}
        onChange={(value) => onTypeChange(value as AnalyticsFieldType)}
      />
      {row.type === AnalyticsFieldType.Array && (
        <Select
          id="column-panel-element-type"
          labelProps={{ label: t(AnalyticsTablesI18nKey.ElementType), required: isAdd }}
          options={ELEMENT_TYPE_OPTIONS}
          value={row.element_type}
          disabled={!isAdd}
          error={errors.element_type}
          invalid={Boolean(errors.element_type)}
          onChange={(value) => onChange({ element_type: value as AnalyticsFieldType })}
        />
      )}
      {row.type === AnalyticsFieldType.Enum &&
        (isAdd ? (
          <div className="flex flex-col gap-2">
            <EnumValuesList enumEntries={enumEntries} errors={enumErrors} />
            {errors.enum_values && !enumErrors.some(Boolean) && <ErrorText text={errors.enum_values} />}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Label label={t(AnalyticsTablesI18nKey.EnumValues)} />
            <ul className="flex flex-wrap gap-2" aria-label={t(AnalyticsTablesI18nKey.EnumValues)}>
              {row.enum_values.map((value, index) => (
                <li key={`${index}-${value}`}>
                  <Badge label={value} />
                </li>
              ))}
            </ul>
            <span className="dial-small-text text-secondary">{t(AnalyticsTablesI18nKey.EnumValuesImmutable)}</span>
          </div>
        ))}
      <Input
        id="column-panel-tag"
        labelProps={{ label: t(AnalyticsTablesI18nKey.Tag) }}
        value={row.tag}
        error={errors.tag}
        invalid={Boolean(errors.tag)}
        onChange={(value) => onChange({ tag: value ?? '' })}
      />
      <Switch
        id="column-panel-nullable"
        labelProps={{ label: t(AnalyticsTablesI18nKey.Nullable) }}
        isOn={!isNullableLocked && row.nullable}
        disabled={!isAdd || isNullableLocked}
        caption={isAdd ? t(AnalyticsTablesI18nKey.ColumnNullableLater) : undefined}
        onChange={(value) => onChange({ nullable: value })}
      />
      <div className="flex items-start gap-2">
        <Switch
          id="column-panel-sensitive"
          labelProps={{ label: t(AnalyticsTablesI18nKey.Sensitive) }}
          isOn={row.sensitive}
          disabled={isSensitiveDisabled || isSensitiveLocked}
          caption={getSensitiveCaption()}
          onChange={(value) => onChange({ sensitive: value })}
        />
        {isSensitiveLocked && (
          <Tooltip tooltip={t(AnalyticsTableAccessI18nKey.SensitiveLocked)}>
            <IconLock size={16} className="text-secondary" aria-hidden />
          </Tooltip>
        )}
      </div>
    </div>
  );
};

export default ColumnPanelForm;
