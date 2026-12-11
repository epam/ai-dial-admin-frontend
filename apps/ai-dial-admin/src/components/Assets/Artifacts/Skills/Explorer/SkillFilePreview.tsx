'use client';

import { FC } from 'react';

import { AttachmentCanvasBody, AttachmentContentType } from '@epam/ai-dial-attachment-canvas';
import '@epam/ai-dial-attachment-canvas/styles.css';
import { NoDataContent, Spinner } from '@epam/ai-dial-ui-kit';

import { configurePdfWorker } from '@/src/components/Runs/View/RowDetails/configure-pdf-worker';
import { BasicI18nKey, SkillExplorerI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import SkillHtmlPreview from './SkillHtmlPreview';
import { useSkillFilePreview } from './use-skill-file-preview';
import { getEntryName } from './utils';

interface Props {
  path: string;
  skillPath: string;
  stagedFile?: File;
}

/**
 * Read-only preview of one non-manifest file, drawn by the same attachment canvas the Runs file popup uses: text,
 * Markdown, JSON and code, images, PDFs, Office files and audio. HTML is drawn by {@link SkillHtmlPreview} instead,
 * in a frame that runs no script. Anything the canvas has no view for shows a "preview not available" message; there is deliberately no download action here.
 */
const SkillFilePreview: FC<Props> = ({ path, skillPath, stagedFile }) => {
  const t = useI18n();
  const { content, loadPdf, isLoading, isUnavailable, onRetry } = useSkillFilePreview({ path, skillPath, stagedFile });

  if (isUnavailable) {
    return <NoDataContent title={t(SkillExplorerI18nKey.PreviewUnavailable)} />;
  }
  if (!content) {
    return <Spinner size={18} fullWidth ariaLabel={t(BasicI18nKey.Loading)} />;
  }

  return (
    <div className="flex flex-1 min-h-0 min-w-0 flex-col overflow-hidden rounded bg-layer-sunken px-6 py-3">
      {content.type === AttachmentContentType.Html ? (
        <SkillHtmlPreview html={content.srcdoc ?? ''} />
      ) : (
        <AttachmentCanvasBody
          content={content}
          fileName={getEntryName(path)}
          isLoading={isLoading}
          configurePdfWorker={configurePdfWorker}
          loadPdf={loadPdf}
          onRetry={onRetry}
          labels={{
            unsupportedLabel: t(SkillExplorerI18nKey.PreviewUnavailable),
            loadErrorLabel: t(SkillExplorerI18nKey.PreviewLoadFailed),
            pdfContentErrorLabel: t(SkillExplorerI18nKey.PreviewLoadFailed),
            loadErrorRetryLabel: t(SkillExplorerI18nKey.Retry),
            loadingLabel: t(BasicI18nKey.Loading),
          }}
        />
      )}
    </div>
  );
};

export default SkillFilePreview;
