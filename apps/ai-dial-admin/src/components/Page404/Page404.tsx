'use client';

import { useRouter } from 'next/navigation';
import { FC } from 'react';

import Icon from '@/public/images/404.svg';
import { ButtonsI18nKey, ErrorI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { ApplicationRoute } from '@/src/types/routes';
import { Badge, BadgeColor, BadgeVariant, LinkButton } from '@epam/ai-dial-ui-kit';

const Page404: FC = () => {
  const router = useRouter();
  const t = useI18n();

  return (
    <div className="size-full flex flex-col items-center justify-center p-4">
      <div className="flex flex-col items-center gap-6 px-4 py-10 bg-layer-sunken border border-secondary rounded-xl shadow animate-fadeIn w-full max-w-md text-center">
        <Icon />
        <div className="flex flex-col items-center gap-2">
          <div className="mb-2">
            <Badge label={t(ErrorI18nKey.Error404)} variant={BadgeVariant.Filled} color={BadgeColor.Blue} />
          </div>
          <h1 className="dial-display3-text text-primary">{t(ErrorI18nKey.PageNotFound)}</h1>
          <p className="dial-small-paragraph-text text-secondary">
            {t(ErrorI18nKey.ResourceNotFound)}
            <br />
            {t(ErrorI18nKey.ReturnToHomepage)}
          </p>
        </div>
        <div className="flex items-center gap-10">
          <LinkButton label={t(ButtonsI18nKey.GoToHomepage)} onClick={() => router.push(ApplicationRoute.Home)} />
          <LinkButton label={t(ButtonsI18nKey.GoBack)} onClick={() => router.back()} />
        </div>
      </div>
    </div>
  );
};

export default Page404;
