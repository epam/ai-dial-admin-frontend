'use client';

import { FC } from 'react';

import classNames from 'classnames';

import { ElementSize, OutlinedButton } from '@epam/ai-dial-ui-kit';

import CopyableText from '@/src/components/Common/CopyableText/CopyableText';
import Grafana from '@/public/images/icons/grafana.svg';
import { GrafanaLinksI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  /** Absent when Grafana is not configured or the request has no trace id; the id is then shown without the button. */
  url?: string | null;
  /** Absent when the request has no trace id, which renders nothing. */
  traceId?: string | null;
}

const OPEN_IN_NEW_TAB_FEATURES = 'noopener,noreferrer';

const TryOutTraceLink: FC<Props> = ({ url, traceId }) => {
  const t = useI18n();

  if (!traceId) {
    return null;
  }

  return (
    <div className={classNames('flex flex-wrap items-center gap-x-3 gap-y-2', { 'justify-between': !!url })}>
      {url && (
        <OutlinedButton
          size={ElementSize.Small}
          className="w-fit"
          iconBefore={<Grafana aria-hidden />}
          label={
            <>
              {t(GrafanaLinksI18nKey.OpenTrace)}
              <span className="sr-only">({t(GrafanaLinksI18nKey.OpensInNewTab)})</span>
            </>
          }
          onClick={() => window.open(url, '_blank', OPEN_IN_NEW_TAB_FEATURES)}
        />
      )}
      <div className="flex min-w-0 items-center gap-2">
        <CopyableText value={traceId} copyLabel={t(GrafanaLinksI18nKey.TraceId)} textClassName="dial-code-text" />
      </div>
    </div>
  );
};

export default TryOutTraceLink;
