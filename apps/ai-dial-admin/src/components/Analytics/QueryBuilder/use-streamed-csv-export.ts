import { useCallback, useEffect, useRef, useState } from 'react';

import {
  CSV_STREAM_EXPORT_ID_FIELD,
  CSV_STREAM_FAILURE_MESSAGE_TYPE,
  CSV_STREAM_PAYLOAD_FIELD,
  CSV_STREAM_STARTED_COOKIE,
} from '@/src/constants/analytics/query-builder';
import { ApiRoute } from '@/src/constants/api-routes';
import { QueryBuilderI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { CsvExportFailureMessage, QueryRequestKind, QueryRunRequest } from '@/src/models/analytics/query-builder';
import { getErrorNotification } from '@/src/utils/notification';

const STARTED_POLL_INTERVAL_MS = 500;
const STARTED_WAIT_CEILING_MS = 60 * 60 * 1000;
const SLOT_LIMIT_ERROR = 'csv_stream_limit_reached';

interface ActiveExport {
  id: string;
  frame: HTMLIFrameElement;
  pollTimer: ReturnType<typeof setInterval>;
  deadline: number;
}

const hasStartedCookie = (exportId: string): boolean =>
  document.cookie.split(';').some((cookie) => cookie.trim() === `${CSV_STREAM_STARTED_COOKIE}=${exportId}`);

const clearStartedCookie = () => {
  document.cookie = `${CSV_STREAM_STARTED_COOKIE}=; Path=/; Max-Age=0; SameSite=Strict`;
};

const createFrame = (name: string): HTMLIFrameElement => {
  const frame = document.createElement('iframe');
  frame.name = name;
  frame.title = name;
  frame.hidden = true;
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden', 'true');
  document.body.appendChild(frame);
  return frame;
};

const submitToFrame = (frameName: string, fields: Record<string, string>) => {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = ApiRoute.AnalyticsQueryCsvStream;
  form.target = frameName;
  form.hidden = true;

  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
  form.remove();
};

const toPayload = (request: QueryRunRequest): string =>
  JSON.stringify(request.kind === QueryRequestKind.Sql ? { sql: request.sql } : { query: request.query });

export const useStreamedCsvExport = () => {
  const t = useI18n();
  const { showNotification } = useNotification();
  const [isExporting, setIsExporting] = useState(false);
  const active = useRef<ActiveExport | null>(null);

  const settle = useCallback((isFrameKept: boolean) => {
    const current = active.current;

    if (!current) {
      return;
    }

    clearInterval(current.pollTimer);

    if (!isFrameKept) {
      current.frame.remove();
    }

    active.current = null;
    setIsExporting(false);
  }, []);

  const startExport = useCallback(
    (request: QueryRunRequest) => {
      if (active.current) {
        return;
      }

      const id = crypto.randomUUID();
      const frame = createFrame(`csv-export-${id}`);

      const pollTimer = setInterval(() => {
        const current = active.current;

        if (!current) {
          return;
        }

        if (hasStartedCookie(current.id)) {
          clearStartedCookie();
          settle(true);
        } else if (Date.now() > current.deadline) {
          settle(false);
        }
      }, STARTED_POLL_INTERVAL_MS);

      active.current = { id, frame, pollTimer, deadline: Date.now() + STARTED_WAIT_CEILING_MS };
      setIsExporting(true);
      submitToFrame(frame.name, { [CSV_STREAM_PAYLOAD_FIELD]: toPayload(request), [CSV_STREAM_EXPORT_ID_FIELD]: id });
    },
    [settle],
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent<CsvExportFailureMessage>) => {
      const current = active.current;
      const data = event.data;

      if (
        !current ||
        event.origin !== window.location.origin ||
        data?.type !== CSV_STREAM_FAILURE_MESSAGE_TYPE ||
        data.exportId !== current.id
      ) {
        return;
      }

      settle(false);

      const { envelope } = data;
      const isSlotLimit = envelope.errorHeader === SLOT_LIMIT_ERROR;
      const message = isSlotLimit
        ? t(QueryBuilderI18nKey.ExportCsvSlotsBusy)
        : (envelope.errorMessage ?? envelope.errorHeader);

      showNotification(getErrorNotification(t(QueryBuilderI18nKey.ExportCsvFailed), message, envelope.requestId));
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [settle, showNotification, t]);

  useEffect(
    () => () => {
      const current = active.current;

      if (current) {
        clearInterval(current.pollTimer);
        current.frame.remove();
        active.current = null;
      }
    },
    [],
  );

  return { isExporting, startExport };
};
