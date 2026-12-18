'use client';

import { useRouter } from 'next/navigation';
import { FC } from 'react';

import { DIAL_ICON_SIZE, DIAL_KIT_ICON_STROKE, LinkButton, StateScreen } from '@epam/ai-dial-ui-kit';
import { IconError404 } from '@tabler/icons-react';

import { ButtonsI18nKey, ErrorI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { ApplicationRoute } from '@/src/types/routes';

const Page404: FC = () => {
  const router = useRouter();
  const t = useI18n();

  return (
    <StateScreen
      icon={<IconError404 size={DIAL_ICON_SIZE.LG} stroke={DIAL_KIT_ICON_STROKE} aria-hidden="true" />}
      title={t(ErrorI18nKey.PageNotFound)}
      description={`${t(ErrorI18nKey.ResourceNotFound)} ${t(ErrorI18nKey.ReturnToHomepage)}`}
      action={
        <div className="flex items-center gap-6">
          <LinkButton label={t(ButtonsI18nKey.GoToHomepage)} onClick={() => router.push(ApplicationRoute.Home)} />
          <LinkButton label={t(ButtonsI18nKey.GoBack)} onClick={() => router.back()} />
        </div>
      }
    />
  );
};

export default Page404;
