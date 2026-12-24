import { ButtonAppearance, DIAL_KIT_ICON_STROKE, ElementSize, PrimaryButton } from '@epam/ai-dial-ui-kit';
import { IconCopy } from '@tabler/icons-react';
import classNames from 'classnames';
import { FC } from 'react';

import { BasicI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { getSuccessNotification } from '@/src/utils/notification';

interface Props {
  title: string;
  value: string;
  valueLabel?: string;
  className?: string;
}

/**
 * A read-only code block with a copy action. Deliberately plain markup rather than the Monaco-backed
 * {@link ../CodeViewer/CodeViewer}: a panel showing several never-edited snippets does not need an
 * editor instance each, and the horizontal scroll is load-bearing — a wrapped line reads as two
 * statements, so the block scrolls rather than wraps.
 */
const CodeSnippet: FC<Props> = ({ title, value, valueLabel = title, className }) => {
  const t = useI18n();
  const { showNotification } = useNotification();

  const onCopy = () => {
    void navigator.clipboard.writeText(value);
    showNotification(getSuccessNotification(`${title} ${t(BasicI18nKey.CopiedSuccessfully)}`));
  };

  return (
    <div className={classNames('flex flex-col gap-2 min-w-0', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="dial-tiny-semi-text text-secondary">{title}</span>
        <PrimaryButton
          appearance={ButtonAppearance.Link}
          size={ElementSize.Small}
          iconBefore={<IconCopy size={16} stroke={DIAL_KIT_ICON_STROKE} aria-hidden />}
          label={<span>{t(ButtonsI18nKey.Copy)}</span>}
          aria-label={`${t(ButtonsI18nKey.Copy)} ${valueLabel}`}
          onClick={onCopy}
        />
      </div>
      <pre className="overflow-x-auto rounded-lg border border-tertiary bg-layer-sunken px-3 py-2 dial-code-text text-secondary">
        {value}
      </pre>
    </div>
  );
};

export default CodeSnippet;
