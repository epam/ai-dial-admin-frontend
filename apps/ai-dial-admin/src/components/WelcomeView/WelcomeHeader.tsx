'use client';

import { OutlinedButton, PrimaryButton } from '@epam/ai-dial-ui-kit';
import { IconExternalLink, IconFileDescription } from '@tabler/icons-react';
import { FC } from 'react';

import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { WelcomeViewI18nKey } from './i18n';

const WelcomeHeader: FC<{ docLink?: string; dialLink?: string; dialButtonName?: string }> = ({
  docLink,
  dialLink,
  dialButtonName,
}) => {
  const t = useI18n();

  return (
    <section className="rounded-xl bg-layer-raised p-6 shadow-md md:p-8">
      <h1 className="mb-2">{t(WelcomeViewI18nKey.Title)}</h1>
      <p className="text-secondary">{t(WelcomeViewI18nKey.Description)}</p>
      {(docLink || dialLink) && (
        <div className="mt-5 flex flex-wrap gap-3">
          {docLink && (
            <PrimaryButton
              iconBefore={<IconFileDescription {...BASE_BUTTON_ICON_PROPS} />}
              label={t(WelcomeViewI18nKey.ViewDocumentation)}
              onClick={() => window.open(docLink, '_blank')}
            />
          )}
          {dialLink && (
            <OutlinedButton
              iconBefore={<IconExternalLink {...BASE_BUTTON_ICON_PROPS} />}
              label={dialButtonName || t(WelcomeViewI18nKey.OpenDial)}
              onClick={() => window.open(dialLink, '_blank')}
            />
          )}
        </div>
      )}
    </section>
  );
};

export default WelcomeHeader;
