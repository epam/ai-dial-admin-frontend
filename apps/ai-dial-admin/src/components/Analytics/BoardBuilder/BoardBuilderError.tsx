'use client';

import { FC } from 'react';

import { OutlinedButton } from '@epam/ai-dial-ui-kit';
import { IconRefresh } from '@tabler/icons-react';

import { BoardBuilderI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { BoardBuilderError as Failure } from '@/src/models/analytics/board-builder';

interface Props {
  error: Failure;
  onRetry: () => void;
}

const BoardBuilderError: FC<Props> = ({ error, onRetry }) => {
  const t = useI18n();

  return (
    <div role="alert" className="flex items-start gap-3 rounded border border-error bg-layer-raised px-4 py-3">
      <div className="flex flex-1 flex-col gap-1">
        <span className="dial-small-semi-text text-error">{t(BoardBuilderI18nKey.Failed)}</span>
        <ul className="flex flex-col gap-1 dial-small-text text-primary">
          {error.reasons.map((reason, index) => (
            <li key={`${reason.target}-${index}`}>{reason.detail}</li>
          ))}
        </ul>
      </div>
      <OutlinedButton
        iconBefore={<IconRefresh {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
        label={t(BoardBuilderI18nKey.Retry)}
        onClick={onRetry}
      />
    </div>
  );
};

export default BoardBuilderError;
