import { AttachmentContentType, OoxmlFileType } from '@epam/ai-dial-attachment-canvas';
import { describe, expect, test } from 'vitest';

import { RunFileRef, RunFileRefKind } from '@/src/components/Runs/Details/RowDetails/models';
import {
  buildTextCanvasContent,
  buildUnsupportedCanvasContent,
  buildUrlBackedCanvasContent,
  getFileDownloadUrl,
  getFilePreviewUrl,
  getFileStatUrl,
  needsFetchedText,
} from '@/src/components/Runs/Details/RowDetails/utils/file-content';
import { ApiRoute } from '@/src/constants/api-routes';

const corePdf = (overrides: Partial<RunFileRef> = {}): RunFileRef => ({
  href: 'files/public/doc.pdf',
  fileName: 'doc.pdf',
  extension: '.pdf',
  kind: RunFileRefKind.Core,
  corePath: 'public/doc.pdf',
  ...overrides,
});

describe('file-content', () => {
  test('builds authenticated preview and download URLs for core paths', () => {
    const ref = corePdf();

    expect(getFilePreviewUrl(ref)).toBe(`${ApiRoute.FilesPreview}?path=${encodeURIComponent('public/doc.pdf')}`);
    expect(getFileDownloadUrl(ref)).toBe(`${ApiRoute.FilesDownload}?path=${encodeURIComponent('public/doc.pdf')}`);
    expect(getFileStatUrl(ref)).toBe(`${ApiRoute.FilesStat}?path=${encodeURIComponent('public/doc.pdf')}`);
  });

  test('has no stat URL for external refs', () => {
    const ref: RunFileRef = {
      href: 'https://cdn.example.com/a.pdf',
      fileName: 'a.pdf',
      extension: '.pdf',
      kind: RunFileRefKind.External,
    };

    expect(getFileStatUrl(ref)).toBeNull();
  });

  test('routes an external URL through the same-origin proxy for preview and download', () => {
    const ref: RunFileRef = {
      href: 'https://cdn.example.com/a.pdf',
      fileName: 'a.pdf',
      extension: '.pdf',
      kind: RunFileRefKind.External,
    };

    const encoded = encodeURIComponent('https://cdn.example.com/a.pdf');

    expect(getFilePreviewUrl(ref)).toBe(`${ApiRoute.FilesExternal}?url=${encoded}`);
    expect(getFileDownloadUrl(ref)).toBe(`${ApiRoute.FilesExternal}?url=${encoded}&download=true`);
  });

  test('routes an Eval Framework dataset short ref through the dataset files download route', () => {
    const ref: RunFileRef = {
      href: '@ef/datasets/41590eab-5abd-4775-9414-b1700c958730/Group1.pdf',
      fileName: 'Group1.pdf',
      extension: '.pdf',
      kind: RunFileRefKind.Dataset,
      entityId: '41590eab-5abd-4775-9414-b1700c958730',
    };

    const expected = `${ApiRoute.DatasetsFilesDownload}?id=${encodeURIComponent(ref.entityId!)}&fileName=${encodeURIComponent('Group1.pdf')}`;
    expect(getFilePreviewUrl(ref)).toBe(expected);
    expect(getFileDownloadUrl(ref)).toBe(expected);
  });

  test('routes an Eval Framework suite short ref through the test-suite files download route', () => {
    const ref: RunFileRef = {
      href: '@ef/suites/abc-123/notes.pdf',
      fileName: 'notes.pdf',
      extension: '.pdf',
      kind: RunFileRefKind.Suite,
      entityId: 'abc-123',
    };

    const expected = `${ApiRoute.TestSuitesFilesDownload}?id=${encodeURIComponent('abc-123')}&fileName=${encodeURIComponent('notes.pdf')}`;
    expect(getFilePreviewUrl(ref)).toBe(expected);
    expect(getFileDownloadUrl(ref)).toBe(expected);
  });

  test('builds PDF content with the first listed page by default', () => {
    expect(buildUrlBackedCanvasContent(corePdf({ pages: [12, 4] }))).toEqual({
      type: AttachmentContentType.Pdf,
      url: `${ApiRoute.FilesPreview}?path=${encodeURIComponent('public/doc.pdf')}`,
      page: 12,
    });
  });

  test('builds PDF content with an explicit page argument', () => {
    expect(buildUrlBackedCanvasContent(corePdf({ pages: [12, 4] }), 4)).toEqual({
      type: AttachmentContentType.Pdf,
      url: `${ApiRoute.FilesPreview}?path=${encodeURIComponent('public/doc.pdf')}`,
      page: 4,
    });
  });

  test('builds OOXML, image, and HTML content from the extension', () => {
    expect(
      buildUrlBackedCanvasContent({
        href: 'public/deck.pptx',
        fileName: 'deck.pptx',
        extension: '.pptx',
        kind: RunFileRefKind.Core,
        corePath: 'public/deck.pptx',
      }),
    ).toEqual({
      type: AttachmentContentType.Ooxml,
      url: `${ApiRoute.FilesPreview}?path=${encodeURIComponent('public/deck.pptx')}`,
      format: OoxmlFileType.Pptx,
    });

    expect(
      buildUrlBackedCanvasContent({
        href: 'public/shot.jpeg',
        fileName: 'shot.jpeg',
        extension: '.jpeg',
        kind: RunFileRefKind.Core,
        corePath: 'public/shot.jpeg',
      })?.type,
    ).toBe(AttachmentContentType.Image);

    expect(
      buildUrlBackedCanvasContent({
        href: 'public/page.html',
        fileName: 'page.html',
        extension: '.html',
        kind: RunFileRefKind.Core,
        corePath: 'public/page.html',
      }),
    ).toMatchObject({ type: AttachmentContentType.Html, isSameOriginUrl: true });
  });

  test('marks text-backed types as needing a fetch and builds them from the body', () => {
    const jsonRef: RunFileRef = {
      href: 'public/data.json',
      fileName: 'data.json',
      extension: '.json',
      kind: RunFileRefKind.Core,
      corePath: 'public/data.json',
    };

    expect(needsFetchedText(jsonRef)).toBe(true);
    expect(buildUrlBackedCanvasContent(jsonRef)).toBeNull();
    expect(buildTextCanvasContent(jsonRef, '{"a":1}')).toEqual({
      type: AttachmentContentType.Json,
      value: { a: 1 },
    });
  });

  test('falls back to unsupported content for unknown types', () => {
    const ref: RunFileRef = {
      href: 'public/archive.zip',
      fileName: 'archive.zip',
      extension: '.zip',
      kind: RunFileRefKind.Core,
      corePath: 'public/archive.zip',
    };

    expect(buildUnsupportedCanvasContent(ref)).toEqual({
      type: AttachmentContentType.Unsupported,
      url: `${ApiRoute.FilesPreview}?path=${encodeURIComponent('public/archive.zip')}`,
    });
  });
});
