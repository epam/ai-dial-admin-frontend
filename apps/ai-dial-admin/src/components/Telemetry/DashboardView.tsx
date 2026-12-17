'use client';
import { FC, useCallback } from 'react';

import Grafana from '@/public/images/icons/grafana.svg';
import { MenuI18nKey, TelemetryI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import ListingSurface from '@/src/components/Common/ListingSurface/ListingSurface';
import PageHeader from '@/src/components/Common/PageHeader/PageHeader';
import HelpButton from '@/src/components/Header/HelpButton/HelpButton';
import Dashboard from '@/src/components/Telemetry/Dashboard';
import { ApplicationRoute } from '@/src/types/routes';
import { LinkButton } from '@epam/ai-dial-ui-kit';

interface Props {
  grafanaLink?: string;
}

const DashboardView: FC<Props> = ({ grafanaLink }) => {
  const t = useI18n();

  const onOpenGrafana = useCallback(() => {
    window.open(grafanaLink, '_blank');
  }, [grafanaLink]);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <PageHeader title={t(MenuI18nKey.Dashboard)} help={<HelpButton isPageHeader />}>
        {grafanaLink && (
          <LinkButton iconBefore={<Grafana />} label={t(TelemetryI18nKey.Grafana)} onClick={onOpenGrafana} />
        )}
      </PageHeader>
      <ListingSurface className="flex flex-col overflow-auto p-6">
        <Dashboard route={ApplicationRoute.Dashboard} />
      </ListingSurface>
    </div>
  );
};

export default DashboardView;
