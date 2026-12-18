'use client';

import { FC } from 'react';

import { DIAL_ICON_SIZE, DIAL_KIT_ICON_STROKE, StateScreen } from '@epam/ai-dial-ui-kit';
import { IconLock } from '@tabler/icons-react';

import { ErrorI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

const Page403: FC = () => {
  const t = useI18n();

  return (
    <StateScreen
      icon={<IconLock size={DIAL_ICON_SIZE.LG} stroke={DIAL_KIT_ICON_STROKE} aria-hidden="true" />}
      title={t(ErrorI18nKey.AccessForbidden)}
      description={`${t(ErrorI18nKey.NoPermission)} ${t(ErrorI18nKey.ContactAdmin)}`}
    />
  );
};

export default Page403;
