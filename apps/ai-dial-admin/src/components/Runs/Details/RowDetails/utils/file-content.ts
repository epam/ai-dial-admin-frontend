import { AttachmentContentType, type AttachmentCanvasContent } from '@epam/ai-dial-attachment-canvas';

import { ApiRoute } from '@/src/constants/api-routes';
import { RunFileRef, RunFileRefKind } from '@/src/components/Runs/Details/RowDetails/models';
import {
  getRunFileExtensionSpec,
  needsFetchedTextForExtension,
  RunFilePreviewKind,
} from '@/src/components/Runs/Details/RowDetails/utils/run-file-extensions';

const getEvalEntityFileUrl = (ref: RunFileRef): string => {
  const route = ref.kind === RunFileRefKind.Suite ? ApiRoute.TestSuitesFilesDownload : ApiRoute.DatasetsFilesDownload;
  return `${route}?id=${encodeURIComponent(ref.entityId ?? '')}&fileName=${encodeURIComponent(ref.fileName)}`;
};

/**
 * Lightweight Core-only existence URL (metadata, no file body). Absent for non-Core refs —
 * those cannot be probed without streaming, so the canvas handles their load errors itself.
 */
export const getFileStatUrl = (ref: RunFileRef): string | null => {
  if (ref.kind !== RunFileRefKind.Core) {
    return null;
  }
  return `${ApiRoute.FilesStat}?path=${encodeURIComponent(ref.corePath ?? ref.href)}`;
};

/**
 * Preview URL the canvas fetches. Core paths go through the authenticated file proxies; `@ef/…`
 * short refs go through the dataset/suite file download routes; external URLs go through the
 * same-origin external proxy (remote hosts usually send no CORS headers).
 */
export const getFilePreviewUrl = (ref: RunFileRef): string => {
  if (ref.kind === RunFileRefKind.External) {
    return `${ApiRoute.FilesExternal}?url=${encodeURIComponent(ref.href)}`;
  }
  if (ref.kind === RunFileRefKind.Dataset || ref.kind === RunFileRefKind.Suite) {
    return getEvalEntityFileUrl(ref);
  }
  return `${ApiRoute.FilesPreview}?path=${encodeURIComponent(ref.corePath ?? ref.href)}`;
};

/** Download URL for the list's hover action. */
export const getFileDownloadUrl = (ref: RunFileRef): string => {
  if (ref.kind === RunFileRefKind.External) {
    return `${ApiRoute.FilesExternal}?url=${encodeURIComponent(ref.href)}&download=true`;
  }
  if (ref.kind === RunFileRefKind.Dataset || ref.kind === RunFileRefKind.Suite) {
    return getEvalEntityFileUrl(ref);
  }
  return `${ApiRoute.FilesDownload}?path=${encodeURIComponent(ref.corePath ?? ref.href)}`;
};

/**
 * True when the canvas needs the file's text body before it can render.
 * URL-backed types (PDF, image, audio, OOXML, HTML) are built without a fetch.
 */
export const needsFetchedText = (ref: RunFileRef): boolean => needsFetchedTextForExtension(ref.extension);

/**
 * Builds canvas content for types that load from a URL. Returns `null` when the type needs fetched text.
 * For PDFs, `page` overrides `ref.pages?.[0]` so the host can navigate without rebuilding the file ref.
 */
export const buildUrlBackedCanvasContent = (
  ref: RunFileRef,
  page: number | undefined = ref.pages?.[0],
  /** Overrides the default preview proxy URL (e.g. after the host probed availability). */
  url: string = getFilePreviewUrl(ref),
): AttachmentCanvasContent | null => {
  const spec = getRunFileExtensionSpec(ref.extension);
  if (!spec) {
    return null;
  }

  switch (spec.kind) {
    case RunFilePreviewKind.Pdf:
      return {
        type: AttachmentContentType.Pdf,
        url,
        ...(page != null ? { page } : {}),
      };
    case RunFilePreviewKind.Image:
      return { type: AttachmentContentType.Image, url };
    case RunFilePreviewKind.Audio:
      return { type: AttachmentContentType.Audio, url };
    case RunFilePreviewKind.Ooxml:
      return { type: AttachmentContentType.Ooxml, url, format: spec.format };
    case RunFilePreviewKind.Html:
      return {
        type: AttachmentContentType.Html,
        url,
        isSameOriginUrl: ref.kind !== RunFileRefKind.External,
      };
    case RunFilePreviewKind.Unsupported:
      return { type: AttachmentContentType.Unsupported, url };
    case RunFilePreviewKind.Json:
    case RunFilePreviewKind.Markdown:
    case RunFilePreviewKind.PlainText:
    case RunFilePreviewKind.Code:
      return null;
  }
};

/** Builds canvas content once the host has fetched the file's text body. */
export const buildTextCanvasContent = (ref: RunFileRef, text: string): AttachmentCanvasContent => {
  const spec = getRunFileExtensionSpec(ref.extension);

  switch (spec?.kind) {
    case RunFilePreviewKind.Json:
      try {
        return { type: AttachmentContentType.Json, value: JSON.parse(text) };
      } catch {
        return { type: AttachmentContentType.PlainText, text };
      }
    case RunFilePreviewKind.Markdown:
      return { type: AttachmentContentType.Markdown, text };
    case RunFilePreviewKind.PlainText:
      return { type: AttachmentContentType.PlainText, text };
    case RunFilePreviewKind.Code:
      return { type: AttachmentContentType.Code, text, language: spec.language };
    default:
      return { type: AttachmentContentType.Unsupported, url: getFilePreviewUrl(ref) };
  }
};

/** Fallback content when the type is not known to the canvas. */
export const buildUnsupportedCanvasContent = (ref: RunFileRef): AttachmentCanvasContent => ({
  type: AttachmentContentType.Unsupported,
  url: getFilePreviewUrl(ref),
});
