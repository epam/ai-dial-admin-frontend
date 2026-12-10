import { OoxmlFileType } from '@epam/ai-dial-attachment-canvas';

/** How the attachment canvas should treat a recognised run-file extension. */
export enum RunFilePreviewKind {
  Pdf = 'pdf',
  Image = 'image',
  Audio = 'audio',
  Ooxml = 'ooxml',
  Html = 'html',
  Json = 'json',
  Markdown = 'markdown',
  PlainText = 'plainText',
  Code = 'code',
  /** Recognised as a file cell, but the canvas has no dedicated renderer. */
  Unsupported = 'unsupported',
}

type RunFileExtensionSpec =
  | { kind: RunFilePreviewKind.Pdf }
  | { kind: RunFilePreviewKind.Image }
  | { kind: RunFilePreviewKind.Audio }
  | { kind: RunFilePreviewKind.Ooxml; format: OoxmlFileType }
  | { kind: RunFilePreviewKind.Html }
  | { kind: RunFilePreviewKind.Json }
  | { kind: RunFilePreviewKind.Markdown }
  | { kind: RunFilePreviewKind.PlainText }
  | { kind: RunFilePreviewKind.Code; language: string }
  | { kind: RunFilePreviewKind.Unsupported };

/**
 * Single source for “is this a file cell?” and “how do we preview it?”.
 * Add an extension here once — parse-file-refs and file-content both read it.
 */
export const RUN_FILE_EXTENSIONS: Readonly<Record<string, RunFileExtensionSpec>> = {
  '.pdf': { kind: RunFilePreviewKind.Pdf },

  '.jpg': { kind: RunFilePreviewKind.Image },
  '.jpeg': { kind: RunFilePreviewKind.Image },
  '.png': { kind: RunFilePreviewKind.Image },
  '.gif': { kind: RunFilePreviewKind.Image },
  '.webp': { kind: RunFilePreviewKind.Image },
  '.svg': { kind: RunFilePreviewKind.Image },
  '.bmp': { kind: RunFilePreviewKind.Image },
  '.avif': { kind: RunFilePreviewKind.Image },
  '.ico': { kind: RunFilePreviewKind.Image },

  '.mp3': { kind: RunFilePreviewKind.Audio },
  '.wav': { kind: RunFilePreviewKind.Audio },
  '.ogg': { kind: RunFilePreviewKind.Audio },
  '.webm': { kind: RunFilePreviewKind.Audio },

  '.docx': { kind: RunFilePreviewKind.Ooxml, format: OoxmlFileType.Docx },
  '.xlsx': { kind: RunFilePreviewKind.Ooxml, format: OoxmlFileType.Xlsx },
  '.pptx': { kind: RunFilePreviewKind.Ooxml, format: OoxmlFileType.Pptx },
  '.csv': { kind: RunFilePreviewKind.Ooxml, format: OoxmlFileType.Csv },

  '.html': { kind: RunFilePreviewKind.Html },
  '.htm': { kind: RunFilePreviewKind.Html },

  '.json': { kind: RunFilePreviewKind.Json },
  '.md': { kind: RunFilePreviewKind.Markdown },
  '.txt': { kind: RunFilePreviewKind.PlainText },

  '.js': { kind: RunFilePreviewKind.Code, language: 'js' },
  '.mjs': { kind: RunFilePreviewKind.Code, language: 'mjs' },
  '.ts': { kind: RunFilePreviewKind.Code, language: 'ts' },
  '.tsx': { kind: RunFilePreviewKind.Code, language: 'tsx' },
  '.jsx': { kind: RunFilePreviewKind.Code, language: 'jsx' },
  '.py': { kind: RunFilePreviewKind.Code, language: 'py' },
  '.css': { kind: RunFilePreviewKind.Code, language: 'css' },
  '.xml': { kind: RunFilePreviewKind.Code, language: 'xml' },

  // Legacy Office / video: open the files popup, but canvas preview is unsupported.
  '.doc': { kind: RunFilePreviewKind.Unsupported },
  '.xls': { kind: RunFilePreviewKind.Unsupported },
  '.ppt': { kind: RunFilePreviewKind.Unsupported },
  '.mp4': { kind: RunFilePreviewKind.Unsupported },
};

export const isKnownRunFileExtension = (extension: string): boolean =>
  Object.prototype.hasOwnProperty.call(RUN_FILE_EXTENSIONS, extension);

export const getRunFileExtensionSpec = (extension: string): RunFileExtensionSpec | undefined =>
  RUN_FILE_EXTENSIONS[extension];

/** True when the canvas needs the file body fetched as text before it can render. */
export const needsFetchedTextForExtension = (extension: string): boolean => {
  const spec = getRunFileExtensionSpec(extension);
  if (!spec) {
    return false;
  }
  return (
    spec.kind === RunFilePreviewKind.Json ||
    spec.kind === RunFilePreviewKind.Markdown ||
    spec.kind === RunFilePreviewKind.PlainText ||
    spec.kind === RunFilePreviewKind.Code
  );
};
