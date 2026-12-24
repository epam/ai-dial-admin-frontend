'use client';
import { FC, useCallback } from 'react';

import Grafana from '@/public/images/icons/grafana.svg';
import { MenuI18nKey, TelemetryI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import ListPage from '@/src/components/Common/PageTemplates/ListPage';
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
    <ListPage
      title={t(MenuI18nKey.Dashboard)}
      bodyClassName="flex flex-col overflow-auto p-6"
      actions={
        grafanaLink && (
          <LinkButton iconBefore={<Grafana />} label={t(TelemetryI18nKey.Grafana)} onClick={onOpenGrafana} />
        )
      }
    >
      <Dashboard route={ApplicationRoute.Dashboard} />
    </ListPage>
  );
};

export default DashboardView;
