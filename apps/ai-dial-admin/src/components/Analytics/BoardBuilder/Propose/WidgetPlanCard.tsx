'use client';

import { FC } from 'react';

import { Notification, NotificationSurface, NotificationType, NotificationVariant } from '@epam/ai-dial-ui-kit';

import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { BOARD_VIEW_LABELS, BOARD_VIEW_SAMPLES } from '@/src/constants/analytics/board-builder-ui';
import { BoardBuilderI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { PlannedWidget } from '@/src/models/analytics/board-builder';

interface Props {
  widget: PlannedWidget;
  number: number;
  notes: string[];
  isDisabled: boolean;
  onRemove: () => void;
}

const WidgetPlanCard: FC<Props> = ({ widget, number, notes, isDisabled, onRemove }) => {
  const t = useI18n();
  const Sample = BOARD_VIEW_SAMPLES[widget.view];
  const details = [
    { label: BoardBuilderI18nKey.Data, value: widget.data },
    { label: BoardBuilderI18nKey.Filter, value: widget.filter },
    { label: BoardBuilderI18nKey.Sort, value: widget.sort },
    { label: BoardBuilderI18nKey.Compare, value: widget.compare },
  ].filter((item) => item.value);

  return (
    <li
      aria-label={t(BoardBuilderI18nKey.WidgetNumber, { number })}
      className="flex min-w-0 flex-col gap-3 rounded border border-primary bg-layer-raised p-4"
    >
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="dial-tiny-semi-text uppercase text-accent">
            {number} · {t(BOARD_VIEW_LABELS[widget.view])}
          </span>
          <h3 className="dial-body-semi-text text-primary">{widget.sub_question}</h3>
          {widget.lets_you_see && <p className="dial-small-text text-secondary">{widget.lets_you_see}</p>}
        </div>
        <RemoveButton
          aria-label={t(BoardBuilderI18nKey.RemoveWidget, { number })}
          disabled={isDisabled}
          onClick={onRemove}
        />
      </div>
      {notes.map((note) => (
        <Notification
          key={note}
          role="note"
          type={NotificationType.SectionMessage}
          variant={NotificationVariant.Warning}
          surface={NotificationSurface.Neutral}
          title={t(BoardBuilderI18nKey.ReviewNote)}
          message={note}
        />
      ))}
      <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Sample className="h-20 w-full text-accent" aria-hidden />
        <dl className="flex min-w-0 flex-col gap-1 dial-small-text">
          {details.map((item) => (
            <div key={item.label} className="flex gap-2">
              <dt className="shrink-0 text-secondary">{t(item.label)}</dt>
              <dd className="min-w-0 text-primary">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </li>
  );
};

export default WidgetPlanCard;
