'use client';

import { IconCheck, IconX } from '@tabler/icons-react';
import { FC } from 'react';

import { PrivilegeMark } from '@/src/components/Analytics/Tables/access/models';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';

interface Props {
  privilege: string;
  mark: PrivilegeMark;
}

const MARK_LABELS: Record<PrivilegeMark, AnalyticsTableAccessI18nKey> = {
  [PrivilegeMark.Granted]: AnalyticsTableAccessI18nKey.MarkGranted,
  [PrivilegeMark.Included]: AnalyticsTableAccessI18nKey.MarkIncluded,
  [PrivilegeMark.None]: AnalyticsTableAccessI18nKey.MarkNone,
};

const PrivilegeMarkCell: FC<Props> = ({ privilege, mark }) => {
  const t = useI18n();

  return (
    <span role="img" aria-label={t(MARK_LABELS[mark], { privilege })} className="flex h-full items-center">
      {mark === PrivilegeMark.None ? (
        <IconX {...BASE_BUTTON_ICON_PROPS} className="text-error" aria-hidden />
      ) : (
        <IconCheck {...BASE_BUTTON_ICON_PROPS} className="text-success" aria-hidden />
      )}
    </span>
  );
};

export default PrivilegeMarkCell;
