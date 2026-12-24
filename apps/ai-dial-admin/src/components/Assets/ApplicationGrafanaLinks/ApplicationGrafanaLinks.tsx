'use client';

import { FC, useMemo } from 'react';

import { DropdownItem } from '@epam/ai-dial-ui-kit';
import { IconExternalLink } from '@tabler/icons-react';

import Grafana from '@/public/images/icons/grafana.svg';
import HeaderActions from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/HeaderActions';
import { AdaptiveHeaderAction } from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/models';
import { GrafanaLinksI18nKey } from '@/src/constants/i18n';
import { MENU_ACTION_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { GrafanaTraceLinks } from '@/src/utils/grafana/models';

interface Props {
  /** Absent when Grafana is not configured, which renders nothing. */
  links?: GrafanaTraceLinks | null;
}

const OPEN_IN_NEW_TAB_FEATURES = 'noopener,noreferrer';

const ApplicationGrafanaLinks: FC<Props> = ({ links }) => {
  const t = useI18n();

  const items = useMemo((): DropdownItem[] => {
    if (!links) {
      return [];
    }

    const opensInNewTab = t(GrafanaLinksI18nKey.OpensInNewTab);
    const getItem = (key: string, label: string, url: string): DropdownItem => ({
      key,
      label: (
        <>
          {label}
          <span className="sr-only"> ({opensInNewTab})</span>
        </>
      ),
      iconAfter: <IconExternalLink {...MENU_ACTION_ICON_PROPS} aria-hidden />,
      onClick: () => window.open(url, '_blank', OPEN_IN_NEW_TAB_FEATURES),
    });

    return [
      getItem('all-traces', t(GrafanaLinksI18nKey.AllTraces), links.allTracesUrl),
      getItem('error-traces', t(GrafanaLinksI18nKey.ErrorTraces), links.errorTracesUrl),
    ];
  }, [links, t]);

  const actions = useMemo<AdaptiveHeaderAction[]>(
    () => [{ id: 'traces', label: t(GrafanaLinksI18nKey.Traces), icon: <Grafana aria-hidden />, items }],
    [t, items],
  );

  if (!links) {
    return null;
  }

  return <HeaderActions actions={actions} />;
};

export default ApplicationGrafanaLinks;
