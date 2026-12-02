import { FC } from 'react';

import { InfoButton, Spinner } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';

import { StatusBadgeI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { STATUS_BADGE_TONES } from './constants';
import { StatusBadgeLeading, StatusBadgeProps } from './models';

const StatusBadge: FC<StatusBadgeProps> = ({
  tone,
  label,
  leading = StatusBadgeLeading.Dot,
  hint,
  trailing,
  className,
}) => {
  const t = useI18n();
  const { backgroundClassName, textClassName } = STATUS_BADGE_TONES[tone];

  return (
    <div className={classNames('inline-flex items-center gap-1', className)}>
      <div
        className={classNames(
          'inline-flex items-center gap-1 px-2 py-0.5 rounded-[120px] dial-tiny-semi-text',
          backgroundClassName,
          textClassName,
        )}
      >
        {leading !== StatusBadgeLeading.None && (
          <span className="flex size-3 shrink-0 items-center justify-center" aria-hidden>
            {leading === StatusBadgeLeading.Spinner ? (
              <Spinner size={12} fullWidth={false} />
            ) : (
              <span className="size-[6px] rounded-full bg-[currentColor]" />
            )}
          </span>
        )}
        <span>{label}</span>
      </div>
      <InfoButton caption={hint} aria-label={t(StatusBadgeI18nKey.Details)} />
      {trailing}
    </div>
  );
};

export default StatusBadge;
