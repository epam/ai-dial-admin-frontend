import { OoxmlFileType } from '@epam/ai-dial-attachment-canvas';
import { describe, expect, test } from 'vitest';

import {
  getRunFileExtensionSpec,
  isKnownRunFileExtension,
  needsFetchedTextForExtension,
  RunFilePreviewKind,
} from '@/src/components/Runs/Details/RowDetails/utils/run-file-extensions';

describe('run-file-extensions', () => {
  test('recognises every mapped extension once', () => {
    expect(isKnownRunFileExtension('.pdf')).toBe(true);
    expect(isKnownRunFileExtension('.pptx')).toBe(true);
    expect(isKnownRunFileExtension('.doc')).toBe(true);
    expect(isKnownRunFileExtension('.zip')).toBe(false);
  });

  test('describes canvas preview kinds from one map', () => {
    expect(getRunFileExtensionSpec('.pdf')).toEqual({ kind: RunFilePreviewKind.Pdf });
    expect(getRunFileExtensionSpec('.pptx')).toEqual({
      kind: RunFilePreviewKind.Ooxml,
      format: OoxmlFileType.Pptx,
    });
    expect(getRunFileExtensionSpec('.ts')).toEqual({ kind: RunFilePreviewKind.Code, language: 'ts' });
    expect(getRunFileExtensionSpec('.mp4')).toEqual({ kind: RunFilePreviewKind.Unsupported });
  });

  test('marks text-backed kinds as needing a fetch', () => {
    expect(needsFetchedTextForExtension('.json')).toBe(true);
    expect(needsFetchedTextForExtension('.md')).toBe(true);
    expect(needsFetchedTextForExtension('.pdf')).toBe(false);
    expect(needsFetchedTextForExtension('.doc')).toBe(false);
  });
});
