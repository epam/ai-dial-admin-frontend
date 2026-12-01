'use client';

import { FC, useCallback, useMemo } from 'react';

import { Popup, PopupSize } from '@epam/ai-dial-ui-kit';
import { RowClickedEvent } from 'ag-grid-community';
import { useRouter } from 'next/navigation';

import GridView from '@/src/components/Grid/GridView/GridView';
import { useScheduleHistory } from '@/src/components/TestSuites/Schedules/use-schedule-history';
import { getFireRunHref, getScheduleHistoryColumns } from '@/src/components/TestSuites/Schedules/utils/history-columns';
import { SchedulesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { ScheduleRun, TestSuiteSchedule } from '@/src/models/evaluation/schedule';

interface Props {
  schedule: TestSuiteSchedule;
  onClose: () => void;
}

const ScheduleHistoryModal: FC<Props> = ({ schedule, onClose }) => {
  const t = useI18n();
  const router = useRouter();
  const { gridOptions, totalElements, onGridReady } = useScheduleHistory(schedule.id);

  const columnDefs = useMemo(() => getScheduleHistoryColumns(t), [t]);

  const onOpenRun = useCallback(
    ({ data, event }: RowClickedEvent<ScheduleRun>) => {
      const href = getFireRunHref(data);
      // The run cell is a real link and navigates itself; routing here too would push twice.
      const isLinkClick = event?.target instanceof Element && event.target.closest('a') != null;
      if (href && !isLinkClick) {
        router.push(href);
      }
    },
    [router],
  );

  const additionalGridOptions = useMemo(() => ({ ...gridOptions, onRowClicked: onOpenRun }), [gridOptions, onOpenRun]);

  return (
    <Popup
      onClose={onClose}
      header={`${schedule.name} — ${t(SchedulesI18nKey.History)}`}
      portalId="ScheduleHistoryModal"
      open={true}
      size={PopupSize.Lg}
    >
      <div className="flex flex-col h-[70vh] p-6 gap-2">
        <span className="dial-small-text text-secondary">
          {t(SchedulesI18nKey.History)}: {totalElements}
        </span>
        <div className="flex-1 min-h-0">
          <GridView
            columnDefs={columnDefs}
            additionalGridOptions={additionalGridOptions}
            emptyDataProps={{
              title: t(SchedulesI18nKey.NoHistory),
              description: t(SchedulesI18nKey.NoHistoryDescription),
            }}
            onGridReady={onGridReady}
            getHref={getFireRunHref}
            storageKey="schedules/history"
          />
        </div>
      </div>
    </Popup>
  );
};

export default ScheduleHistoryModal;
