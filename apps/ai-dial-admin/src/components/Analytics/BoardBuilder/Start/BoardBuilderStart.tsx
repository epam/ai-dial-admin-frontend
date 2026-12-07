'use client';

import { FC, FormEvent, useState } from 'react';

import { OutlinedButton, PrimaryButton, Textarea } from '@epam/ai-dial-ui-kit';

import { BOARD_BUILDER_EXAMPLES } from '@/src/constants/analytics/board-builder-ui';
import { BoardBuilderI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  isDisabled: boolean;
  onStart: (question: string) => void;
}

const BoardBuilderStart: FC<Props> = ({ isDisabled, onStart }) => {
  const t = useI18n();
  const [question, setQuestion] = useState('');
  const isStartDisabled = isDisabled || !question.trim();

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!isStartDisabled) onStart(question.trim());
  };

  return (
    <form
      className="mx-auto flex w-full max-w-[880px] flex-1 flex-col items-center justify-center gap-5 text-center"
      onSubmit={onSubmit}
    >
      <h2 className="dial-h2-text text-primary">{t(BoardBuilderI18nKey.StartTitle)}</h2>
      <p className="dial-body-text text-secondary">{t(BoardBuilderI18nKey.StartDescription)}</p>
      <div className="flex w-full items-start gap-2">
        <div className="min-w-0 flex-1">
          <Textarea
            id="board-builder-question"
            aria-label={t(BoardBuilderI18nKey.Question)}
            placeholder={t(BoardBuilderI18nKey.QuestionPlaceholder)}
            className="h-auto max-h-40 min-h-11 [field-sizing:content]"
            value={question}
            onChange={setQuestion}
            disabled={isDisabled}
            rows={1}
          />
        </div>
        <PrimaryButton type="submit" label={t(BoardBuilderI18nKey.Start)} disabled={isStartDisabled} />
      </div>
      <ul aria-label={t(BoardBuilderI18nKey.Examples)} className="flex flex-wrap justify-center gap-2">
        {BOARD_BUILDER_EXAMPLES.map((example) => (
          <li key={example}>
            <OutlinedButton label={t(example)} disabled={isDisabled} onClick={() => setQuestion(t(example))} />
          </li>
        ))}
      </ul>
    </form>
  );
};

export default BoardBuilderStart;
