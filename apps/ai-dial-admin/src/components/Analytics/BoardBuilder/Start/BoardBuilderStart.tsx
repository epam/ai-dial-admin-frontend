'use client';

import { FC, useState } from 'react';

import { OutlinedButton } from '@epam/ai-dial-ui-kit';

import PromptInput from '@/src/components/Common/PromptInput/PromptInput';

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

  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-1 flex-col items-center justify-center gap-5 text-center">
      <h2 className="dial-h2-text text-primary">{t(BoardBuilderI18nKey.StartTitle)}</h2>
      <p className="dial-body-text text-secondary">{t(BoardBuilderI18nKey.StartDescription)}</p>
      <div className="w-full text-left">
        <PromptInput
          id="board-builder-question"
          value={question}
          label={t(BoardBuilderI18nKey.Question)}
          placeholder={t(BoardBuilderI18nKey.QuestionPlaceholder)}
          sendLabel={t(BoardBuilderI18nKey.Start)}
          isDisabled={isDisabled}
          onChange={setQuestion}
          onSend={onStart}
        />
      </div>
      <ul aria-label={t(BoardBuilderI18nKey.Examples)} className="flex flex-wrap justify-center gap-2">
        {BOARD_BUILDER_EXAMPLES.map((example) => (
          <li key={example}>
            <OutlinedButton label={t(example)} disabled={isDisabled} onClick={() => setQuestion(t(example))} />
          </li>
        ))}
      </ul>
    </div>
  );
};

export default BoardBuilderStart;
