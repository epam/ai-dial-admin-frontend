'use client';

import { FC } from 'react';

import { Badge, BadgeColor, BadgeVariant } from '@epam/ai-dial-ui-kit';

import Icon from '@/public/images/403.svg';
import { ErrorI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

const Page403: FC = () => {
  const t = useI18n();

  return (
    <div className="size-full flex flex-col items-center justify-center p-4">
      <div className="flex flex-col items-center gap-6 px-4 py-10 bg-layer-sunken border border-secondary rounded-xl shadow animate-fadeIn w-full max-w-md text-center">
        <Icon />
        <div className="flex flex-col items-center gap-2">
          <div className="mb-2">
            <Badge label={t(ErrorI18nKey.Error403)} variant={BadgeVariant.Filled} color={BadgeColor.Blue} />
          </div>
          <h1 className="dial-display3-text text-primary">{t(ErrorI18nKey.AccessForbidden)}</h1>
          <p className="dial-small-paragraph-text text-secondary">
            {t(ErrorI18nKey.NoPermission)}
            <br />
            {t(ErrorI18nKey.ContactAdmin)}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Page403;
