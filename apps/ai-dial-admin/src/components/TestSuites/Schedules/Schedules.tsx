'use client';

import { FC, useCallback, useState } from 'react';
import { createPortal } from 'react-dom';

import {
  ConfirmationPopup,
  ConfirmationPopupVariant,
  NoDataContent,
  PrimaryButton,
  Spinner,
} from '@epam/ai-dial-ui-kit';
import { IconPlus } from '@tabler/icons-react';

import ScheduleCard from '@/src/components/TestSuites/Schedules/ScheduleCard';
import ScheduleHistoryModal from '@/src/components/TestSuites/Schedules/ScheduleHistoryModal';
import ScheduleModal from '@/src/components/TestSuites/Schedules/ScheduleModal';
import { useSchedules } from '@/src/components/TestSuites/Schedules/use-schedules';
import { ButtonsI18nKey, SchedulesI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { TestSuiteSchedule, TestSuiteScheduleDetail } from '@/src/models/evaluation/schedule';
import { TestSuite } from '@/src/models/evaluation/test-suite';

interface Props {
  selectedTestSuite: TestSuite;
}

const Schedules: FC<Props> = ({ selectedTestSuite }) => {
  const t = useI18n();
  const { schedules, isLoading, onLoadDetail, onCreate, onUpdate, onPause, onResume, onRemove } = useSchedules(
    selectedTestSuite.id as string,
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editedSchedule, setEditedSchedule] = useState<TestSuiteScheduleDetail | undefined>(undefined);
  const [loadingEditId, setLoadingEditId] = useState<string | undefined>(undefined);
  const [scheduleToDelete, setScheduleToDelete] = useState<TestSuiteSchedule | undefined>(undefined);
  const [historySchedule, setHistorySchedule] = useState<TestSuiteSchedule | undefined>(undefined);

  const onCloseHistory = useCallback(() => setHistorySchedule(undefined), []);

  const onOpenCreateModal = useCallback(() => {
    setEditedSchedule(undefined);
    setIsModalOpen(true);
  }, []);

  /** The list rows carry no run configuration, so the form opens only once the full schedule has been read. */
  const onOpenEditModal = useCallback(
    async (schedule: TestSuiteSchedule) => {
      if (loadingEditId) {
        return;
      }
      setLoadingEditId(schedule.id);
      try {
        const detail = await onLoadDetail(schedule.id);
        if (detail) {
          setEditedSchedule(detail);
          setIsModalOpen(true);
        }
      } finally {
        setLoadingEditId(undefined);
      }
    },
    [loadingEditId, onLoadDetail],
  );

  const onCloseModal = useCallback(() => {
    setEditedSchedule(undefined);
    setIsModalOpen(false);
  }, []);

  const onSubmitSchedule = useCallback(
    (body: Parameters<typeof onCreate>[0]) => (editedSchedule ? onUpdate(editedSchedule.id, body) : onCreate(body)),
    [editedSchedule, onCreate, onUpdate],
  );

  const onCloseDeleteModal = useCallback(() => setScheduleToDelete(undefined), []);

  const onConfirmDelete = useCallback(async () => {
    const schedule = scheduleToDelete;
    onCloseDeleteModal();
    if (schedule) {
      await onRemove(schedule.id);
    }
  }, [scheduleToDelete, onCloseDeleteModal, onRemove]);

  const hasSchedules = schedules.length > 0;

  return (
    <>
      <div className="size-full flex flex-col gap-6">
        <div className="flex flex-row justify-between items-center gap-4">
          <span className="dial-small-text text-secondary">
            {t(SchedulesI18nKey.Schedules)}: {schedules.length}
          </span>
          <PrimaryButton
            label={t(SchedulesI18nKey.CreateSchedule)}
            iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
            onClick={onOpenCreateModal}
          />
        </div>
        {/* Until the first response lands there are no schedules yet, which must not read as "no schedules". */}
        {isLoading && !hasSchedules ? (
          <Spinner size={44} fullWidth />
        ) : (
          <div className="flex-1 min-w-0 min-h-0 overflow-y-auto">
            {hasSchedules ? (
              <div className="flex flex-col gap-4">
                {schedules.map((schedule) => (
                  <ScheduleCard
                    key={schedule.id}
                    schedule={schedule}
                    isEditLoading={loadingEditId === schedule.id}
                    onOpenHistory={() => setHistorySchedule(schedule)}
                    onPause={() => onPause(schedule)}
                    onResume={() => onResume(schedule)}
                    onEdit={() => onOpenEditModal(schedule)}
                    onDelete={() => setScheduleToDelete(schedule)}
                  />
                ))}
              </div>
            ) : (
              <NoDataContent
                title={t(SchedulesI18nKey.NoSchedules)}
                description={t(SchedulesI18nKey.NoSchedulesDescription)}
              />
            )}
          </div>
        )}
      </div>
      {isModalOpen &&
        createPortal(
          <ScheduleModal schedule={editedSchedule} onClose={onCloseModal} onSubmit={onSubmitSchedule} />,
          document.body,
        )}
      {historySchedule &&
        createPortal(<ScheduleHistoryModal schedule={historySchedule} onClose={onCloseHistory} />, document.body)}
      {scheduleToDelete &&
        createPortal(
          <ConfirmationPopup
            portalId="ScheduleDeleteModal"
            onClose={onCloseDeleteModal}
            header={t(SchedulesI18nKey.DeleteTitle)}
            variant={ConfirmationPopupVariant.Danger}
            open={true}
            confirmLabel={t(ButtonsI18nKey.Delete)}
            onConfirm={onConfirmDelete}
          >
            <div className="flex flex-col h-full overflow-auto px-6 py-4 gap-2">
              <span className="text-secondary dial-small-text">{t(SchedulesI18nKey.DeleteDescription)}</span>
            </div>
          </ConfirmationPopup>,
          document.body,
        )}
    </>
  );
};

export default Schedules;
