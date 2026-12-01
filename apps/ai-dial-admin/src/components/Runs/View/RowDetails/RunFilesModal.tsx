'use client';

import { FC, useCallback, useEffect, useMemo, useState } from 'react';

import {
  AttachmentCanvasBody,
  type AttachmentCanvasContent,
  AttachmentContentType,
  AttachmentErrorType,
} from '@epam/ai-dial-attachment-canvas';
import '@epam/ai-dial-attachment-canvas/styles.css';
import { Popup, PopupSize, Spinner } from '@epam/ai-dial-ui-kit';

import { RunFileRef, RunFileRefKind } from '@/src/components/Runs/Details/RowDetails/models';
import {
  buildTextCanvasContent,
  buildUnsupportedCanvasContent,
  buildUrlBackedCanvasContent,
  getFilePreviewUrl,
  getFileStatUrl,
  needsFetchedText,
} from '@/src/components/Runs/Details/RowDetails/utils/file-content';
import { configurePdfWorker } from '@/src/components/Runs/View/RowDetails/configure-pdf-worker';
import RunFilesList from '@/src/components/Runs/View/RowDetails/RunFilesList';
import { RunsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  fieldLabel: string;
  files: RunFileRef[];
  onClose: () => void;
}

const loadErrorContent = (ref: RunFileRef, label?: string): AttachmentCanvasContent => ({
  type: AttachmentContentType.Error,
  errorType: AttachmentErrorType.LoadFailed,
  url: getFilePreviewUrl(ref),
  ...(label != null ? { label } : {}),
});

const RunFilesModal: FC<Props> = ({ fieldLabel, files, onClose }) => {
  const t = useI18n();
  const [selectedHref, setSelectedHref] = useState(files[0]?.href ?? '');
  const [selectedPage, setSelectedPage] = useState<number | undefined>(files[0]?.pages?.[0]);
  const [urlRetryCount, setUrlRetryCount] = useState(0);
  const [coreAvailable, setCoreAvailable] = useState<boolean | null>(null);
  const [fetchedContent, setFetchedContent] = useState<AttachmentCanvasContent | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const selected = files.find((file) => file.href === selectedHref) ?? files[0];
  const unavailableLabel = t(RunsI18nKey.FilePreviewUnavailable);
  const needsCoreStat = selected?.kind === RunFileRefKind.Core && !needsFetchedText(selected);

  // URL-backed types build once Core existence is known (or immediately for non-Core).
  // Never full-body-probe a preview URL — that double-streams large PDFs and can stall Core.
  const urlBackedContent = useMemo(() => {
    if (!selected) {
      return null;
    }
    if (needsCoreStat && coreAvailable !== true) {
      return null;
    }
    void urlRetryCount; // dependency only: a retry rebuilds the content so the canvas reloads the URL
    return buildUrlBackedCanvasContent(selected, selectedPage);
  }, [coreAvailable, needsCoreStat, selected, selectedPage, urlRetryCount]);

  const resolveFetchedContent = useCallback(
    async (file: RunFileRef, signal: AbortSignal) => {
      if (!needsFetchedText(file)) {
        if (signal.aborted) {
          return;
        }
        setFetchedContent(buildUnsupportedCanvasContent(file));
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const response = await fetch(getFilePreviewUrl(file), { signal });
        if (response.status === 404) {
          throw Object.assign(new Error('unavailable'), { unavailable: true });
        }
        if (!response.ok) {
          throw new Error(`preview failed: ${response.status}`);
        }
        const text = await response.text();
        if (signal.aborted) {
          return;
        }
        setFetchedContent(buildTextCanvasContent(file, text));
      } catch (error) {
        if (signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
          return;
        }
        const unavailable = error instanceof Error && 'unavailable' in error && error.unavailable === true;
        setFetchedContent(loadErrorContent(file, unavailable ? unavailableLabel : undefined));
      } finally {
        if (!signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [unavailableLabel],
  );

  // Core url-backed: metadata-only existence check (no file body).
  useEffect(() => {
    if (!selected || !needsCoreStat) {
      setCoreAvailable(null);
      return;
    }

    const statUrl = getFileStatUrl(selected);
    if (!statUrl) {
      setCoreAvailable(true);
      return;
    }

    void urlRetryCount; // dependency only: a retry re-runs the existence check
    const controller = new AbortController();
    setCoreAvailable(null);
    setFetchedContent(null);
    setIsLoading(true);

    void (async () => {
      try {
        const response = await fetch(statUrl, { signal: controller.signal });
        if (controller.signal.aborted) {
          return;
        }
        if (response.status === 404) {
          setCoreAvailable(false);
          setFetchedContent(loadErrorContent(selected, unavailableLabel));
          return;
        }
        if (!response.ok) {
          setCoreAvailable(false);
          setFetchedContent(loadErrorContent(selected));
          return;
        }
        setCoreAvailable(true);
      } catch (error) {
        if (controller.signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
          return;
        }
        setCoreAvailable(false);
        setFetchedContent(loadErrorContent(selected));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, [needsCoreStat, selected, unavailableLabel, urlRetryCount]);

  useEffect(() => {
    if (!selected || urlBackedContent || needsCoreStat) {
      return;
    }
    const controller = new AbortController();
    void resolveFetchedContent(selected, controller.signal);
    return () => controller.abort();
  }, [needsCoreStat, resolveFetchedContent, selected, urlBackedContent]);

  const onSelect = useCallback((file: RunFileRef) => {
    setSelectedHref(file.href);
    setSelectedPage(file.pages?.[0]);
    setCoreAvailable(null);
    setFetchedContent(null);
  }, []);

  const onSelectPage = useCallback((file: RunFileRef, page: number) => {
    setSelectedHref(file.href);
    setSelectedPage(page);
  }, []);

  const onRetry = useCallback(() => {
    if (!selected) {
      return;
    }
    if (urlBackedContent || needsCoreStat) {
      setUrlRetryCount((count) => count + 1);
      return;
    }
    const controller = new AbortController();
    void resolveFetchedContent(selected, controller.signal);
  }, [needsCoreStat, resolveFetchedContent, selected, urlBackedContent]);

  const content = urlBackedContent ?? fetchedContent;
  // Cover the gap before the Core stat effect sets `isLoading` (and while it runs with no content yet).
  const showPreviewLoader = !content && (isLoading || (needsCoreStat && coreAvailable === null));
  const isUnavailableError =
    content?.type === AttachmentContentType.Error && 'label' in content && content.label === unavailableLabel;

  if (!selected) {
    return null;
  }

  return (
    <Popup
      onClose={onClose}
      header={fieldLabel}
      headerDivider
      portalId="RunFilesModal"
      open
      size={PopupSize.Lg}
      className="md:h-[80vh]"
    >
      {/* Popup body is `grow` (block), not a flex container — use h-full like ScoreModal, not flex-1. */}
      <div className="flex h-full min-h-0 gap-5 px-6 pb-6 pt-2">
        <RunFilesList
          files={files}
          selectedHref={selected.href}
          selectedPage={selectedPage}
          onSelect={onSelect}
          onSelectPage={onSelectPage}
        />
        <div className="flex h-full min-w-0 min-h-0 flex-1 flex-col overflow-hidden rounded bg-layer-sunken px-6 py-3">
          {/* Stays mounted so assistive tech announces the text when it appears. */}
          <span role="status" aria-live="polite" className="sr-only">
            {showPreviewLoader ? t(RunsI18nKey.FilePreviewLoading) : null}
          </span>
          {showPreviewLoader && (
            <div className="flex h-full w-full items-center justify-center" aria-hidden>
              <Spinner size={40} fullWidth />
            </div>
          )}
          {content && (
            <AttachmentCanvasBody
              content={content}
              fileName={selected.fileName}
              isLoading={isLoading}
              configurePdfWorker={configurePdfWorker}
              onRetry={onRetry}
              labels={{
                unsupportedLabel: t(RunsI18nKey.FilePreviewUnsupported),
                loadErrorLabel: isUnavailableError ? unavailableLabel : t(RunsI18nKey.FilePreviewLoadError),
                pdfContentErrorLabel: unavailableLabel,
                loadErrorRetryLabel: t(RunsI18nKey.FilePreviewRetry),
                loadingLabel: t(RunsI18nKey.FilePreviewLoading),
              }}
            />
          )}
        </div>
      </div>
    </Popup>
  );
};

export default RunFilesModal;
