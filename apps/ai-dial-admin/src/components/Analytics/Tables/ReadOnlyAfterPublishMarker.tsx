'use client';

import { FC } from 'react';

import { Tooltip } from '@epam/ai-dial-ui-kit';
import { IconAlertTriangleFilled } from '@tabler/icons-react';

import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

const ICON_SIZE = 14;

const ReadOnlyAfterPublishMarker: FC = () => {
  const t = useI18n();
  const text = t(AnalyticsTablesI18nKey.ReadOnlyAfterPublishing);

  return (
    <Tooltip tooltip={<span>{text}</span>} asChild>
      <button type="button" aria-label={text} className="flex shrink-0 items-center">
        <IconAlertTriangleFilled className="text-warning-icon" size={ICON_SIZE} aria-hidden />
      </button>
    </Tooltip>
  );
};

export default ReadOnlyAfterPublishMarker;
