'use client';

import { FC, useId } from 'react';

import classNames from 'classnames';

import BoardBuilderCard from '@/src/components/Analytics/BoardBuilder/BoardBuilderCard';
import { BOARD_FORM_OPTIONS } from '@/src/constants/analytics/board-builder-ui';
import { BoardBuilderI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { UnderstandResult } from '@/src/models/analytics/board-builder';

interface Props {
  result: UnderstandResult;
}

const UnderstandReview: FC<Props> = ({ result }) => {
  const t = useI18n();
  const formsLabelId = useId();

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <BoardBuilderCard label={t(BoardBuilderI18nKey.UnderstoodAs)}>
          <p className="dial-h3-text text-primary">{result.understood_as}</p>
        </BoardBuilderCard>
        <BoardBuilderCard label={t(BoardBuilderI18nKey.Board)}>
          <p className="dial-body-semi-text text-primary">{result.board.name}</p>
          <p className="dial-small-text text-secondary">{result.board.description}</p>
        </BoardBuilderCard>
      </div>
      <BoardBuilderCard label={t(BoardBuilderI18nKey.KeyFacts)}>
        <dl className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {result.key_facts.map((fact) => (
            <div key={fact.label} className="flex flex-col gap-1">
              <dt className="dial-tiny-text text-secondary">{fact.label}</dt>
              <dd className="dial-small-semi-text text-primary">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </BoardBuilderCard>
      <BoardBuilderCard label={t(BoardBuilderI18nKey.BoardForm)} labelId={formsLabelId}>
        <ul aria-labelledby={formsLabelId} className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {BOARD_FORM_OPTIONS.map((option) => {
            const isPicked = option.form === result.board.form;
            return (
              <li
                key={option.form}
                aria-current={isPicked ? 'true' : undefined}
                className={classNames(
                  'flex flex-col gap-1 rounded border px-3 py-2',
                  isPicked ? 'border-accent bg-control-accent-alpha' : 'border-secondary',
                )}
              >
                <span className="dial-small-semi-text text-primary">{t(option.label)}</span>
                <span className="dial-tiny-text text-secondary">{t(option.hint)}</span>
              </li>
            );
          })}
        </ul>
      </BoardBuilderCard>
    </div>
  );
};

export default UnderstandReview;
