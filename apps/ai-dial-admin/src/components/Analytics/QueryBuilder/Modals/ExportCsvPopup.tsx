'use client';

import { FC, useState } from 'react';

import { ButtonVariant, NumberInput, Popup, PopupSize, RadioGroup } from '@epam/ai-dial-ui-kit';

import { useAllRowsAvailability } from '@/src/components/Analytics/QueryBuilder/Modals/use-all-rows-availability';
import { useExportRowCount } from '@/src/components/Analytics/QueryBuilder/Modals/use-export-row-count';
import { parseExportRowCount } from '@/src/components/Analytics/QueryBuilder/utils/csv-export';
import { ButtonsI18nKey, QueryBuilderI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { CsvExportChoice, CsvExportRowScope, QueryRunRequest } from '@/src/models/analytics/query-builder';

interface Props {
  request: QueryRunRequest;
  shownRowCount: number;
  onExport: (choice: CsvExportChoice) => void;
  onClose: () => void;
}

const ExportCsvPopup: FC<Props> = ({ request, shownRowCount, onExport, onClose }) => {
  const t = useI18n();
  const [scope, setScope] = useState(CsvExportRowScope.First);
  const rowCount = useExportRowCount(request, shownRowCount);
  const isAllRowsAvailable = useAllRowsAvailability(request);

  const parsedRowCount = parseExportRowCount(rowCount.value);
  const isFirstRows = scope === CsvExportRowScope.First;
  const isInvalid = isFirstRows && parsedRowCount == null;

  const onChangeScope = (value: string) => setScope(value as CsvExportRowScope);

  const onConfirm = () => {
    if (!isFirstRows) {
      onExport({ scope: CsvExportRowScope.All });
    } else if (parsedRowCount != null) {
      onExport({ scope: CsvExportRowScope.First, rowCount: parsedRowCount });
    }
  };

  const rowCountField = (
    <NumberInput
      id="exportCsvRowCount"
      integer
      value={rowCount.value}
      labelProps={{ label: t(QueryBuilderI18nKey.ExportCsvRowCount) }}
      error={isInvalid ? t(QueryBuilderI18nKey.ExportCsvRowCountInvalid) : void 0}
      onChange={rowCount.onChange}
    />
  );

  const items = [
    { value: CsvExportRowScope.First, label: t(QueryBuilderI18nKey.ExportCsvLimitRows), content: rowCountField },
    ...(isAllRowsAvailable
      ? [
          {
            value: CsvExportRowScope.All,
            label: t(QueryBuilderI18nKey.ExportCsvAllRows),
            caption: t(QueryBuilderI18nKey.ExportCsvAllRowsCaption),
          },
        ]
      : []),
  ];

  return (
    <Popup
      open={true}
      portalId="ExportCsvPopup"
      size={PopupSize.Sm}
      header={t(ButtonsI18nKey.ExportCsv)}
      onClose={onClose}
      mainButtons={[
        { label: t(ButtonsI18nKey.Cancel), onClick: onClose },
        {
          label: t(ButtonsI18nKey.ExportCsv),
          variant: ButtonVariant.Primary,
          disabled: isInvalid,
          onClick: onConfirm,
        },
      ]}
    >
      <div className="px-6 py-4">
        <RadioGroup
          id="exportCsvScope"
          ariaLabel={t(QueryBuilderI18nKey.ExportCsvScope)}
          items={items}
          value={scope}
          onChange={onChangeScope}
        />
      </div>
    </Popup>
  );
};

export default ExportCsvPopup;
