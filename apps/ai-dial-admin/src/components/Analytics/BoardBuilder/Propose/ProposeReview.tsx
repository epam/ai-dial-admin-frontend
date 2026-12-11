'use client';

import { FC } from 'react';

import { Notification, NotificationSurface, NotificationType, NotificationVariant } from '@epam/ai-dial-ui-kit';

import BoardBuilderCard from '@/src/components/Analytics/BoardBuilder/BoardBuilderCard';
import WidgetPlanCard from '@/src/components/Analytics/BoardBuilder/Propose/WidgetPlanCard';
import { BoardBuilderI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { ProposeResult } from '@/src/models/analytics/board-builder';

interface Props {
  result: ProposeResult;
  isDisabled: boolean;
  onRemoveWidget: (index: number) => void;
}

const ProposeReview: FC<Props> = ({ result, isDisabled, onRemoveWidget }) => {
  const t = useI18n();
  const reviewNotes = result.review_notes ?? [];
  const planNotes = reviewNotes.filter((note) => note.widget_id == null);
  const getWidgetNotes = (widgetId: string) =>
    reviewNotes.filter((note) => note.widget_id === widgetId).map((note) => note.detail);

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label={t(BoardBuilderI18nKey.Summary)}
        className="flex flex-wrap items-baseline gap-x-6 gap-y-2 rounded border border-accent bg-control-accent-alpha px-4 py-3"
      >
        <p className="min-w-0 flex-1 dial-small-text text-primary">
          <span className="dial-tiny-semi-text uppercase text-accent">{t(BoardBuilderI18nKey.Summary)}</span>{' '}
          {result.summary}
        </p>
        {result.not_split_by.length > 0 && (
          <p className="dial-small-text text-secondary">
            {t(BoardBuilderI18nKey.NotSplitBy)}: <span className="text-primary">{result.not_split_by.join(' · ')}</span>
          </p>
        )}
      </section>
      {planNotes.map((note) => (
        <Notification
          key={note.detail}
          role="note"
          type={NotificationType.SectionMessage}
          variant={NotificationVariant.Warning}
          surface={NotificationSurface.Neutral}
          title={t(BoardBuilderI18nKey.ReviewNote)}
          message={note.detail}
        />
      ))}
      <ul className="grid gap-4 lg:grid-cols-2">
        {result.widgets.map((widget, index) => (
          <WidgetPlanCard
            key={`${index}-${widget.sub_question}`}
            widget={widget}
            number={index + 1}
            notes={getWidgetNotes(widget.id)}
            isDisabled={isDisabled}
            onRemove={() => onRemoveWidget(index)}
          />
        ))}
      </ul>
      {result.dropped.length > 0 && (
        <BoardBuilderCard label={t(BoardBuilderI18nKey.Dropped)}>
          <ul className="flex flex-col gap-2 dial-small-text">
            {result.dropped.map((item) => (
              <li key={item.sub_question} className="flex flex-col">
                <span className="text-primary">{item.sub_question}</span>
                <span className="text-secondary">{item.reason}</span>
              </li>
            ))}
          </ul>
        </BoardBuilderCard>
      )}
    </div>
  );
};

export default ProposeReview;
