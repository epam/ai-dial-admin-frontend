'use client';

import { FC } from 'react';

import { GhostButton, Spinner } from '@epam/ai-dial-ui-kit';
import { IconPlayerStop } from '@tabler/icons-react';

import { ButtonsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';

interface Props {
  label: string;
  onStop?: () => void;
}

const SPINNER_SIZE = 32;

const BoardBuilderProgress: FC<Props> = ({ label, onStop }) => {
  const t = useI18n();

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 py-16">
      <p role="status" aria-live="polite" className="dial-body-text text-secondary">
        {label}
      </p>
      <Spinner size={SPINNER_SIZE} fullWidth={false} ariaLabel={label} />
      {onStop && (
        <GhostButton
          iconBefore={<IconPlayerStop {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
          label={t(ButtonsI18nKey.Stop)}
          onClick={onStop}
        />
      )}
    </div>
  );
};

export default BoardBuilderProgress;
