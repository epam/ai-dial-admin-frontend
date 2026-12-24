import { ButtonAppearance, PrimaryButton, Spinner, Textarea, TextareaResize } from '@epam/ai-dial-ui-kit';
import { FC, useMemo, useState } from 'react';

import { addRows } from '@/src/app/[lang]/tables/actions';
import { buildRowsTemplate, parseRowsJson } from '@/src/components/Analytics/Tables/ConnectPanel/utils';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { AnalyticsTable } from '@/src/models/analytics/table';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';

interface Props {
  table: AnalyticsTable;
}

const FIELD_ROWS = 14;
const LOADER_SIZE = 18;

const ConnectManualInsert: FC<Props> = ({ table }) => {
  const t = useI18n();
  const { showNotification } = useNotification();
  const [text, setText] = useState(() => buildRowsTemplate(table));
  const [isInserting, setIsInserting] = useState(false);
  const rows = useMemo(() => parseRowsJson(text), [text]);

  const onInsertRows = async () => {
    if (!rows || isInserting) return;
    setIsInserting(true);
    try {
      const res = await addRows(table.name, { rows });
      showNotification(
        res.success
          ? getSuccessNotification(t(AnalyticsTablesI18nKey.RowsInserted))
          : getErrorNotification(t(AnalyticsTablesI18nKey.ActionFailed), res.errorMessage, res.requestId),
      );
    } catch {
      showNotification(getErrorNotification(t(AnalyticsTablesI18nKey.ActionFailed)));
    } finally {
      setIsInserting(false);
    }
  };

  return (
    <>
      <p>{t(AnalyticsTablesI18nKey.ConnectManualInsertHint)}</p>
      <Textarea
        aria-label={t(AnalyticsTablesI18nKey.ConnectManualInsertField)}
        className="dial-code-text"
        rows={FIELD_ROWS}
        resize={TextareaResize.Vertical}
        spellCheck={false}
        value={text}
        error={rows ? undefined : t(AnalyticsTablesI18nKey.InvalidRowsJson)}
        onChange={setText}
      />
      <PrimaryButton
        appearance={ButtonAppearance.Outlined}
        className="self-start"
        label={t(AnalyticsTablesI18nKey.InsertRows)}
        iconBefore={isInserting ? <Spinner size={LOADER_SIZE} fullWidth={false} /> : undefined}
        disabled={!rows}
        aria-disabled={isInserting || undefined}
        aria-busy={isInserting}
        onClick={onInsertRows}
      />
    </>
  );
};

export default ConnectManualInsert;
