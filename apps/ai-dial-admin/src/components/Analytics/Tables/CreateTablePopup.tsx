'use client';

import { FC, useState } from 'react';

import { useRouter } from 'next/navigation';

import {
  Popup,
  Input,
  RadioGroup,
  PopupSize,
  RadioButtonWithContent,
  RadioGroupItem,
  RadioGroupOrientation,
  Select,
  Textarea,
} from '@epam/ai-dial-ui-kit';
import { toRadioItems } from '@/src/utils/radio-items';

import { getFormPopupButtons } from '@/src/components/Common/FormPopup/utils';
import { ButtonsI18nKey, AnalyticsTablesI18nKey } from '@/src/constants/i18n';

import { createTable } from '@/src/app/[lang]/tables/actions';
import { TABLE_TYPE_LABEL } from '@/src/components/Analytics/Tables/constants';
import { createTableForm, tableDetailHref } from '@/src/components/Analytics/Tables/utils';
import { WRITE_MODE_OPTIONS } from '@/src/constants/analytics/tables';

import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { AnalyticsTable, AnalyticsTableType, CreateTableDto, TableWriteMode } from '@/src/models/analytics/table';
import { CreateTableForm } from '@/src/models/analytics/tables-ui';
import { getAnalyticsIdentifierError } from '@/src/utils/validation/analytics-table-error';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';

interface Props {
  tables: AnalyticsTable[];
  onClose: () => void;
  onCreated: () => void;
}

const DESCRIPTION_ROWS = 4;

const CreateTablePopup: FC<Props> = ({ tables, onClose, onCreated }) => {
  const t = useI18n();
  const router = useRouter();
  const { showNotification } = useNotification();

  const [form, setForm] = useState<CreateTableForm>(createTableForm);
  const isSource = form.type === AnalyticsTableType.Source;

  const update = <K extends keyof CreateTableForm>(key: K, value: CreateTableForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const typeItems: RadioGroupItem[] = Object.values(AnalyticsTableType).map((type) => ({
    value: type,
    label: t(TABLE_TYPE_LABEL[type]),
  }));

  const writeModeRadios: RadioButtonWithContent[] = WRITE_MODE_OPTIONS.map((option) => ({
    id: option.value,
    name: t(option.labelKey),
    caption: t(option.descriptionKey),
  }));

  const sourceOptions = tables
    .filter((tbl) => tbl.type === AnalyticsTableType.Source)
    .map((tbl) => ({ value: tbl.name, label: tbl.name }));

  const existingNames = tables.map((tbl) => tbl.name);
  const nameError = getAnalyticsIdentifierError(form.name, existingNames, t);

  const canSubmit = Boolean(form.name.trim()) && !nameError && (isSource || Boolean(form.sourceTable));

  const onSubmit = async () => {
    const trimmed = form.name.trim();
    if (!canSubmit) return;

    const dto: CreateTableDto = isSource
      ? {
          name: trimmed,
          type: AnalyticsTableType.Source,
          ...(form.description.trim() ? { description: form.description.trim() } : {}),
          write: form.write,
        }
      : {
          name: trimmed,
          type: AnalyticsTableType.Enrichment,
          source_table: form.sourceTable,
          ...(form.description.trim() ? { description: form.description.trim() } : {}),
        };

    const res = await createTable(dto);
    if (res.success) {
      showNotification(getSuccessNotification(t(AnalyticsTablesI18nKey.Created)));
      onCreated();
      onClose();
      router.push(tableDetailHref(trimmed));
    } else {
      showNotification(getErrorNotification(t(AnalyticsTablesI18nKey.ActionFailed), res.errorMessage, res.requestId));
    }
  };

  return (
    <Popup
      open
      onClose={onClose}
      portalId="qb-create-table"
      size={PopupSize.Sm}
      header={t(AnalyticsTablesI18nKey.CreateTableTitle)}
      mainButtons={getFormPopupButtons({
        cancelLabel: t(ButtonsI18nKey.Cancel),
        submitLabel: t(ButtonsI18nKey.Create),
        isSubmitDisabled: !canSubmit,
        onCancel: onClose,
        onSubmit: onSubmit,
      })}
    >
      <div className="flex flex-col gap-4 p-6">
        <Input
          id="table-name"
          labelProps={{ label: t(AnalyticsTablesI18nKey.Name), required: true }}
          value={form.name}
          error={nameError?.text}
          invalid={Boolean(nameError)}
          onChange={(v) => update('name', v ?? '')}
        />
        <Textarea
          id="table-description"
          labelProps={{ label: t(AnalyticsTablesI18nKey.Description) }}
          rows={DESCRIPTION_ROWS}
          value={form.description}
          onChange={(v) => update('description', v)}
        />
        <RadioGroup
          id="table-type"
          labelProps={{ label: t(AnalyticsTablesI18nKey.TableType) }}
          orientation={RadioGroupOrientation.Column}
          items={typeItems}
          value={form.type}
          onChange={(value) => update('type', value as AnalyticsTableType)}
        />
        {isSource && (
          <RadioGroup
            id="table-write-mode"
            labelProps={{
              label: t(AnalyticsTablesI18nKey.WriteMode),
              caption: t(AnalyticsTablesI18nKey.WriteModeHint),
            }}
            orientation={RadioGroupOrientation.Column}
            items={toRadioItems(writeModeRadios)}
            value={form.write}
            onChange={(id) => update('write', id as TableWriteMode)}
          />
        )}
        {!isSource && (
          <Select
            id="table-source"
            labelProps={{ label: t(AnalyticsTablesI18nKey.SourceTable), required: true }}
            placeholder={t(AnalyticsTablesI18nKey.SelectSourceTable)}
            options={sourceOptions}
            value={form.sourceTable}
            onChange={(v) => update('sourceTable', v as string)}
          />
        )}
      </div>
    </Popup>
  );
};

export default CreateTablePopup;
