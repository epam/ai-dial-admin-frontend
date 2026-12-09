'use client';
/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- the notices scroll when they outgrow the step and must be keyboard accessible. */
import { Spinner } from '@epam/ai-dial-ui-kit';
import { FC, useEffect, useMemo, useRef, useState } from 'react';

import { previewAnalyticsImportConfig } from '@/src/app/[lang]/import-config/actions';
import AnalyticsImportGrid from '@/src/components/ImportConfig/ConfigurationPreview/AnalyticsImportGrid';
import AnalyticsImportNotices from '@/src/components/ImportConfig/ConfigurationPreview/AnalyticsImportNotices';
import {
  getAnalyticsImportRows,
  isAnalyticsImportBlocked,
} from '@/src/components/ImportConfig/ConfigurationPreview/analytics-import.utils';
import { ExportI18nKey, ImportI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { CatalogImportPreview, CatalogImportResult } from '@/src/models/analytics/catalog-import';
import { CatalogResolutionPolicy } from '@/src/types/analytics/import';
import { isUnreachableResponse } from '@/src/utils/api/is-unreachable-response';
import { getErrorNotification } from '@/src/utils/notification';

interface Props {
  importBody: FormData;
  policy: CatalogResolutionPolicy;
  isAccessIncluded: boolean;
  result?: CatalogImportResult;
  isReusedNamesAcknowledged: boolean;
  onChangeReusedNamesAcknowledged: (isAcknowledged: boolean) => void;
  onBlockedChange: (isBlocked: boolean) => void;
}

const AnalyticsImportPreview: FC<Props> = ({
  importBody,
  policy,
  isAccessIncluded,
  result,
  isReusedNamesAcknowledged,
  onChangeReusedNamesAcknowledged,
  onBlockedChange,
}) => {
  const t = useI18n();
  const { showNotification } = useNotification();
  const showNotificationRef = useRef(showNotification);
  const getReqRef = useRef(useProtectedRequest());
  const tRef = useRef(t);

  const [preview, setPreview] = useState<CatalogImportPreview>();
  const [isLoading, setIsLoading] = useState(true);

  // The confirmation is sent on the import only: the preview reports re-used names either way.
  useEffect(() => {
    const loadPreview = async () => {
      setIsLoading(true);
      setPreview(undefined);
      const res = await getReqRef.current(previewAnalyticsImportConfig, importBody, policy, false, isAccessIncluded);
      setIsLoading(false);

      if (res.success && res.response) {
        setPreview(res.response as CatalogImportPreview);
      } else {
        const message = isUnreachableResponse(res)
          ? tRef.current(ImportI18nKey.AnalyticsPreviewFailed)
          : res.errorMessage;
        showNotificationRef.current(
          getErrorNotification(tRef.current(ExportI18nKey.PreviewUnavailable), message, res.requestId),
        );
      }
    };

    void loadPreview();
  }, [importBody, policy, isAccessIncluded]);

  useEffect(() => {
    onBlockedChange(!!result || isAnalyticsImportBlocked(preview, isReusedNamesAcknowledged));
  }, [preview, result, isReusedNamesAcknowledged, onBlockedChange]);

  const source = result ?? preview;
  const rows = useMemo(() => (source ? getAnalyticsImportRows(source, t) : undefined), [source, t]);

  if (isLoading) {
    return (
      <div className="flex flex-col size-full justify-center items-center">
        <Spinner size={45} className="h-auto" fullWidth />
        <p className="mt-3 text-primary dial-small-text">{t(ImportI18nKey.ConfigurationParsing)}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full gap-3">
      <div
        role="region"
        aria-label={t(ImportI18nKey.AnalyticsNotices)}
        tabIndex={0}
        className="flex flex-col gap-3 min-h-0 shrink overflow-y-auto empty:hidden"
      >
        <AnalyticsImportNotices
          policy={policy}
          preview={preview}
          result={result}
          isAccessIncluded={isAccessIncluded}
          isReusedNamesAcknowledged={isReusedNamesAcknowledged}
          onChangeReusedNamesAcknowledged={onChangeReusedNamesAcknowledged}
        />
      </div>
      {rows && (
        <div className="flex flex-col flex-1 min-h-72 shrink-0">
          <AnalyticsImportGrid rows={rows} hasResult={!!result} />
        </div>
      )}
    </div>
  );
};

export default AnalyticsImportPreview;
