'use client';

import { IconArrowRight, IconDownload, IconUpload, IconWorldCog } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import { FC } from 'react';

import { MenuI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { ApplicationRoute } from '@/src/types/routes';
import { WelcomeViewI18nKey } from './i18n';

const AdminTools: FC<{ showConfigTransfer: boolean }> = ({ showConfigTransfer }) => {
  const router = useRouter();
  const t = useI18n();

  return (
    <section>
      <h2 className="mb-1">{t(WelcomeViewI18nKey.AdminTools)}</h2>
      <p className="mb-4 dial-small-text text-secondary">{t(WelcomeViewI18nKey.AdminToolsDescription)}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ...(showConfigTransfer
            ? [
                {
                  label: MenuI18nKey.ImportConfig,
                  description: WelcomeViewI18nKey.ImportConfigDescription,
                  icon: IconDownload,
                  route: ApplicationRoute.ImportConfig,
                },
                {
                  label: MenuI18nKey.ExportConfig,
                  description: WelcomeViewI18nKey.ExportConfigDescription,
                  icon: IconUpload,
                  route: ApplicationRoute.ExportConfig,
                },
              ]
            : []),
          {
            label: MenuI18nKey.SystemProperties,
            description: WelcomeViewI18nKey.SystemPropertiesDescription,
            icon: IconWorldCog,
            route: ApplicationRoute.SystemProperties,
          },
        ].map(({ label, description, icon: Icon, route }) => (
          <button
            key={label}
            type="button"
            aria-label={t(label)}
            onClick={() => router.push(route)}
            className="flex min-w-0 items-center gap-3 rounded-xl bg-layer-raised p-4 text-left shadow-md hover:bg-control-accent-alpha"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-layer-sunken text-accent">
              <Icon {...BASE_BUTTON_ICON_PROPS} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block dial-small-semi-text">{t(label)}</span>
              <span className="block dial-tiny-text text-secondary">{t(description)}</span>
            </span>
            <IconArrowRight {...BASE_BUTTON_ICON_PROPS} className="shrink-0 text-secondary" aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  );
};

export default AdminTools;
