'use client';

import {
  type AttachmentCanvasContent,
  AttachmentContentType,
  AttachmentErrorType,
} from '@epam/ai-dial-attachment-canvas';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { ApiRoute } from '@/src/constants/api-routes';
import { TEXT_PREVIEW_MAX_BYTES } from './constants';
import {
  buildTextCanvasContent,
  buildUrlCanvasContent,
  canPreviewStaged,
  getSkillPreviewSpec,
  isTextPreview,
} from './utils';

interface Params {
  /** The file's path inside the bundle. */
  path: string;
  /** The skill's own path, for reading a saved file. */
  skillPath: string;
  /** Set for a file added in the explorer and not yet uploaded: it is previewed from memory, not from Core. */
  stagedFile?: File;
}

interface TextState {
  content?: AttachmentCanvasContent;
  isLoading: boolean;
  isTooLarge: boolean;
}

const LOADING_TEXT: TextState = { isLoading: true, isTooLarge: false };

const getSavedFileUrl = (skillPath: string, path: string, attempt: number) => {
  const url = `${ApiRoute.SkillsPreview}?path=${encodeURIComponent(skillPath)}&filePath=${encodeURIComponent(path)}`;
  // A retry changes the URL so the canvas loads it again.
  return attempt > 0 ? `${url}&retry=${attempt}` : url;
};

/**
 * What the detail pane hands the attachment canvas for one file. A saved file is read from the preview route; a
 * staged one from its `File`.
 *
 * - Text, Markdown, JSON, code and HTML are read here and given to the canvas as text. HTML is shown from its source
 *   because the preview route cannot be framed: every response is `X-Frame-Options: DENY`.
 * - Images, PDFs, Office files and audio are given as a URL the canvas loads itself.
 * - A staged file is shown only when the page can do it without fetching a `blob:` URL, which its CSP forbids: text
 *   and HTML from memory, an image through an object URL, a PDF as the `File` itself through `loadPdf`. A staged Office
 *   file or audio file, a text file over the size limit and a type the canvas has no view for are `isUnavailable`.
 */
export const useSkillFilePreview = ({ path, skillPath, stagedFile }: Params) => {
  const spec = useMemo(() => getSkillPreviewSpec(path), [path]);
  const isText = isTextPreview(spec);
  const isAvailable = spec != null && (stagedFile == null || canPreviewStaged(spec));
  const [attempt, setAttempt] = useState(0);
  const [text, setText] = useState<TextState>(LOADING_TEXT);

  // The object URL is made and released by one effect, so React Strict Mode's extra mount/cleanup pass cannot leave
  // the page holding a URL that was already revoked.
  const needsObjectUrl = stagedFile != null && isAvailable && !isText;
  const [objectUrl, setObjectUrl] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (!stagedFile || !needsObjectUrl) {
      setObjectUrl(undefined);
      return;
    }
    const url = URL.createObjectURL(stagedFile);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [stagedFile, needsObjectUrl]);

  const loadPdf = useCallback(
    async (url: string): Promise<Blob> => {
      if (stagedFile && url === objectUrl) {
        return stagedFile;
      }
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Could not load ${url}: ${response.status}`);
      }
      return response.blob();
    },
    [stagedFile, objectUrl],
  );

  useEffect(() => {
    if (!isText || !isAvailable) {
      return;
    }
    let isCurrent = true;
    setText(LOADING_TEXT);

    const failed = (): TextState => ({
      isLoading: false,
      isTooLarge: false,
      content: {
        type: AttachmentContentType.Error,
        errorType: AttachmentErrorType.LoadFailed,
        url: getSavedFileUrl(skillPath, path, attempt),
      },
    });

    const load = async (): Promise<TextState> => {
      try {
        if (stagedFile) {
          if (stagedFile.size > TEXT_PREVIEW_MAX_BYTES) {
            return { isLoading: false, isTooLarge: true };
          }
          return {
            isLoading: false,
            isTooLarge: false,
            content: buildTextCanvasContent(spec, await stagedFile.text()),
          };
        }
        const response = await fetch(getSavedFileUrl(skillPath, path, attempt));
        if (!response.ok) {
          return failed();
        }
        if (Number(response.headers.get('content-length')) > TEXT_PREVIEW_MAX_BYTES) {
          return { isLoading: false, isTooLarge: true };
        }
        return { isLoading: false, isTooLarge: false, content: buildTextCanvasContent(spec, await response.text()) };
      } catch {
        return failed();
      }
    };

    load().then((next) => {
      if (isCurrent) {
        setText(next);
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [isText, isAvailable, spec, path, skillPath, stagedFile, attempt]);

  const onRetry = useCallback(() => setAttempt((count) => count + 1), []);

  if (!isAvailable) {
    return { content: undefined, loadPdf: undefined, isLoading: false, isUnavailable: true, onRetry };
  }
  if (isText) {
    return {
      content: text.content,
      loadPdf: undefined,
      isLoading: text.isLoading,
      isUnavailable: text.isTooLarge,
      onRetry,
    };
  }
  // A staged file has no content until its object URL exists.
  const url = stagedFile ? objectUrl : getSavedFileUrl(skillPath, path, attempt);
  return {
    content: url ? buildUrlCanvasContent(spec, url) : undefined,
    loadPdf: stagedFile ? loadPdf : undefined,
    isLoading: false,
    isUnavailable: false,
    onRetry,
  };
};
