'use client';

import { FC } from 'react';

import { EllipsisTooltip, GhostButton, Spinner } from '@epam/ai-dial-ui-kit';
import { IconEdit, IconHistory, IconPlayerPause, IconPlayerPlay } from '@tabler/icons-react';

import ContentWithLinks from '@/src/components/Common/ContentWithLinks/ContentWithLinks';
import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { formatCron, getScheduleSummary } from '@/src/components/TestSuites/Schedules/utils/format-cron';
import { MetricCardFieldRow, MetricCardTag } from '@/src/components/TestSuites/Metrics/MetricBindingsDisplay';
import { ActionMenuOperationI18nKey, ButtonsI18nKey, SchedulesI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useCurrentLocale, useI18n } from '@/src/locales/client';
import { TestSuiteSchedule } from '@/src/models/evaluation/schedule';
import { formatDateTimeToLocalString } from '@/src/utils/formatting/date';

interface Props {
  schedule: TestSuiteSchedule;
  /** True while the full schedule is being read for editing. */
  isEditLoading?: boolean;
  onOpenHistory: () => void;
  onPause: () => void;
  onResume: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** One schedule: when it fires in words (the raw cron only when it has no wording), its state and its actions. */
const ScheduleCard: FC<Props> = ({
  schedule,
  isEditLoading = false,
  onOpenHistory,
  onPause,
  onResume,
  onEdit,
  onDelete,
}) => {
  const t = useI18n();
  const locale = useCurrentLocale();

  const summary = getScheduleSummary(schedule.cron, locale);
  const nextRun = schedule.nextRunTime ? formatDateTimeToLocalString(schedule.nextRunTime) : '';
  const updated = schedule.updatedAt ? formatDateTimeToLocalString(schedule.updatedAt) : '';

  return (
    <div
      className="flex flex-row items-start gap-24 border-b border-tertiary pb-4 rounded"
      role="article"
      aria-label={schedule.name}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <EllipsisTooltip text={schedule.name} />

        {schedule.description && (
          <p className="dial-tiny-text text-secondary">
            <ContentWithLinks text={schedule.description} />
          </p>
        )}

        <div className="flex flex-col gap-2">
          <MetricCardFieldRow label={t(SchedulesI18nKey.FieldSchedule)}>
            {summary ? (
              <span className="dial-tiny-text text-primary py-1">{t(summary.key, summary.params)}</span>
            ) : (
              <MetricCardTag>{formatCron(schedule.cron)}</MetricCardTag>
            )}
          </MetricCardFieldRow>
          <MetricCardFieldRow label={t(SchedulesI18nKey.ColumnTimezone)}>
            <span className="dial-tiny-text text-primary py-1">{schedule.timezone}</span>
          </MetricCardFieldRow>
          {nextRun && (
            <MetricCardFieldRow label={t(SchedulesI18nKey.ColumnNextRun)}>
              <span className="dial-tiny-text text-primary py-1">{nextRun}</span>
            </MetricCardFieldRow>
          )}
          {schedule.createdBy && (
            <MetricCardFieldRow label={t(SchedulesI18nKey.ColumnCreatedBy)}>
              <span className="dial-tiny-text text-primary py-1">{schedule.createdBy}</span>
            </MetricCardFieldRow>
          )}
          {updated && (
            <MetricCardFieldRow label={t(SchedulesI18nKey.ColumnUpdated)}>
              <span className="dial-tiny-text text-primary py-1">{updated}</span>
            </MetricCardFieldRow>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-row gap-2">
        <GhostButton
          label={t(SchedulesI18nKey.History)}
          className="text-accent-primary"
          onClick={onOpenHistory}
          iconBefore={<IconHistory {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
        />
        {schedule.paused ? (
          <GhostButton
            label={t(ActionMenuOperationI18nKey.Resume)}
            className="text-accent-primary"
            onClick={onResume}
            iconBefore={<IconPlayerPlay {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
          />
        ) : (
          <GhostButton
            label={t(ActionMenuOperationI18nKey.Pause)}
            className="text-accent-primary"
            onClick={onPause}
            iconBefore={<IconPlayerPause {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
          />
        )}
        <RemoveButton label={t(ButtonsI18nKey.Delete)} onClick={onDelete} />
        <GhostButton
          label={t(ButtonsI18nKey.Edit)}
          className="text-accent-primary"
          onClick={onEdit}
          disabled={isEditLoading}
          aria-busy={isEditLoading}
          iconBefore={isEditLoading ? <Spinner size={16} /> : <IconEdit {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
        />
      </div>
    </div>
  );
};

export default ScheduleCard;
