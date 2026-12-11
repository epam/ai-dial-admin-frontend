import { AttachmentContentType, OoxmlFileType } from '@epam/ai-dial-attachment-canvas';
import { DialFileNodeType } from '@epam/ai-dial-react-file-manager';
import { describe, expect, test } from 'vitest';

import { FolderNameError, SkillEntryKind, UploadError } from '../models';
import {
  buildDuplicatePath,
  buildSkillFileTree,
  buildTextCanvasContent,
  buildUrlCanvasContent,
  canPreviewStaged,
  getAddTargetFolder,
  getChildEntries,
  getEntryName,
  getFolderAndAncestors,
  getFolderPaths,
  getParentPath,
  getSkillPreviewSpec,
  getPathsUnder,
  isPathUnder,
  isTextPreview,
  resolveCandidatePath,
  validateUploadCandidates,
  joinPath,
  validateFolderName,
} from '../utils';

const FILES = ['notes.txt', 'SKILL.md', 'scripts/build.py', 'scripts/lib/util.py', 'zeta.md'];

describe('path helpers', () => {
  test('split and join paths', () => {
    expect(getParentPath('a/b/c.md')).toBe('a/b');
    expect(getParentPath('c.md')).toBe('');
    expect(getEntryName('a/b/c.md')).toBe('c.md');
    expect(joinPath('', 'c.md')).toBe('c.md');
    expect(joinPath('a/b', 'c.md')).toBe('a/b/c.md');
  });

  test('isPathUnder does not match a sibling that shares a prefix', () => {
    expect(isPathUnder('scripts/a.py', 'scripts')).toBe(true);
    expect(isPathUnder('scripts', 'scripts')).toBe(true);
    expect(isPathUnder('scripts-old/a.py', 'scripts')).toBe(false);
  });

  test('getPathsUnder returns files at any depth below a folder', () => {
    expect(getPathsUnder('scripts', FILES)).toEqual(['scripts/build.py', 'scripts/lib/util.py']);
  });
});

describe('getFolderPaths', () => {
  test('implies every ancestor of a file and includes temporary folders', () => {
    expect([...getFolderPaths(FILES, ['empty/inner'])].sort()).toEqual([
      'empty',
      'empty/inner',
      'scripts',
      'scripts/lib',
    ]);
  });
});

describe('getChildEntries', () => {
  test('lists SKILL.md first, then folders, then files, by name', () => {
    const entries = getChildEntries(FILES, ['docs'], '');
    expect(entries.map((entry) => entry.path)).toEqual(['SKILL.md', 'docs', 'scripts', 'notes.txt', 'zeta.md']);
    expect(entries[1].kind).toBe(SkillEntryKind.Folder);
  });

  test('lists only the direct children of a folder', () => {
    expect(getChildEntries(FILES, [], 'scripts').map((entry) => entry.path)).toEqual([
      'scripts/lib',
      'scripts/build.py',
    ]);
  });

  test('an empty temporary folder has no entries', () => {
    expect(getChildEntries(FILES, ['docs'], 'docs')).toEqual([]);
  });
});

describe('buildSkillFileTree', () => {
  test('nests folders and marks node types and parents', () => {
    const tree = buildSkillFileTree(FILES, []);
    expect(tree[0]).toMatchObject({
      path: 'SKILL.md',
      nodeType: DialFileNodeType.ITEM,
      parentPath: null,
      folderId: '',
    });

    const scripts = tree.find((node) => node.path === 'scripts');
    expect(scripts?.nodeType).toBe(DialFileNodeType.FOLDER);
    expect(scripts?.items?.map((node) => node.path)).toEqual(['scripts/lib', 'scripts/build.py']);
    expect(scripts?.items?.[0].items?.[0]).toMatchObject({
      path: 'scripts/lib/util.py',
      parentPath: 'scripts/lib',
      folderId: 'scripts/lib',
    });
  });

  test('shows a temporary folder with no files', () => {
    const tree = buildSkillFileTree(['SKILL.md'], ['docs']);
    expect(tree.map((node) => node.path)).toEqual(['SKILL.md', 'docs']);
    expect(tree[1].items).toEqual([]);
  });
});

describe('validateFolderName', () => {
  test.each([
    ['', FolderNameError.Empty],
    ['   ', FolderNameError.Empty],
    ['a/b', FolderNameError.InvalidChars],
    ['a:b', FolderNameError.InvalidChars],
    ['.hidden', FolderNameError.LeadingDot],
    ['x'.repeat(161), FolderNameError.TooLong],
    ['scripts', FolderNameError.Duplicate],
  ])('rejects %j', (name, expected) => {
    expect(validateFolderName(name, ['scripts'])).toBe(expected);
  });

  test('accepts a valid unique name', () => {
    expect(validateFolderName('docs', ['scripts'])).toBeNull();
  });
});

describe('getSkillPreviewSpec', () => {
  test.each([
    'README.md',
    'data.JSON',
    'run.py',
    'logo.png',
    'paper.pdf',
    'notes.txt',
    'report.docx',
    'page.html',
    'deploy.yaml',
    'run.sh',
  ])('knows how to show %s', (path) => {
    expect(getSkillPreviewSpec(path)).toBeDefined();
  });

  test.each(['archive.zip', 'Makefile', 'movie.mp4', 'old.doc', 'dir.with.dots/file'])('has no view for %s', (path) => {
    expect(getSkillPreviewSpec(path)).toBeUndefined();
  });

  test('shows a shell script as code in its own language', () => {
    expect(getSkillPreviewSpec('scripts/run.sh')).toEqual({ kind: 'code', language: 'sh' });
  });
});

describe('isTextPreview and canPreviewStaged', () => {
  test('text types are read as text and can be shown before they are saved', () => {
    ['a.md', 'a.json', 'a.txt', 'a.py', 'a.yaml', 'a.html'].forEach((path) => {
      const spec = getSkillPreviewSpec(path);
      expect(isTextPreview(spec)).toBe(true);
      expect(canPreviewStaged(spec)).toBe(true);
    });
  });

  test('an image is loaded from a URL and can be shown before it is saved', () => {
    const spec = getSkillPreviewSpec('a.png');
    expect(isTextPreview(spec)).toBe(false);
    expect(canPreviewStaged(spec)).toBe(true);
  });

  test.each(['a.docx', 'a.mp3'])('%s is loaded from a URL and needs saving first', (path) => {
    const spec = getSkillPreviewSpec(path);
    expect(isTextPreview(spec)).toBe(false);
    expect(canPreviewStaged(spec)).toBe(false);
  });

  test('a PDF is loaded from a URL, and can be shown before it is saved', () => {
    const spec = getSkillPreviewSpec('a.pdf');
    expect(isTextPreview(spec)).toBe(false);
    expect(canPreviewStaged(spec)).toBe(true);
  });

  test('a type with no view can be shown in neither way', () => {
    expect(isTextPreview(undefined)).toBe(false);
    expect(canPreviewStaged(undefined)).toBe(false);
  });
});

describe('buildUrlCanvasContent', () => {
  test.each([
    ['a.png', { type: AttachmentContentType.Image, url: 'u' }],
    ['a.pdf', { type: AttachmentContentType.Pdf, url: 'u' }],
    ['a.mp3', { type: AttachmentContentType.Audio, url: 'u' }],
    ['a.docx', { type: AttachmentContentType.Ooxml, url: 'u', format: OoxmlFileType.Docx }],
  ])('builds the canvas content of %s', (path, expected) => {
    expect(buildUrlCanvasContent(getSkillPreviewSpec(path), 'u')).toEqual(expected);
  });

  test('builds nothing for a text type or an unknown type', () => {
    expect(buildUrlCanvasContent(getSkillPreviewSpec('a.md'), 'u')).toBeUndefined();
    // HTML is shown from its source: the preview route cannot be framed.
    expect(buildUrlCanvasContent(getSkillPreviewSpec('a.html'), 'u')).toBeUndefined();
    expect(buildUrlCanvasContent(undefined, 'u')).toBeUndefined();
  });
});

describe('buildTextCanvasContent', () => {
  test.each([
    ['a.md', '# t', { type: AttachmentContentType.Markdown, text: '# t' }],
    ['a.txt', 'plain', { type: AttachmentContentType.PlainText, text: 'plain' }],
    ['a.py', 'x = 1', { type: AttachmentContentType.Code, text: 'x = 1', language: 'py' }],
    ['a.json', '{"a":1}', { type: AttachmentContentType.Json, value: { a: 1 } }],
    ['a.html', '<p>x</p>', { type: AttachmentContentType.Html, srcdoc: '<p>x</p>' }],
  ])('builds the canvas content of %s', (path, text, expected) => {
    expect(buildTextCanvasContent(getSkillPreviewSpec(path), text)).toEqual(expected);
  });

  test('falls back to plain text for JSON that does not parse', () => {
    expect(buildTextCanvasContent(getSkillPreviewSpec('a.json'), '{oops')).toEqual({
      type: AttachmentContentType.PlainText,
      text: '{oops',
    });
  });

  test('builds nothing for a URL-loaded type or an unknown type', () => {
    expect(buildTextCanvasContent(getSkillPreviewSpec('a.png'), 'x')).toBeUndefined();
    expect(buildTextCanvasContent(undefined, 'x')).toBeUndefined();
  });
});

describe('getAddTargetFolder', () => {
  const folders = getFolderPaths(FILES, []);

  test('targets the selected folder', () => {
    expect(getAddTargetFolder('scripts/lib', folders)).toBe('scripts/lib');
  });

  test.each([['notes.txt'], ['scripts/build.py'], ['']])('targets the root when %j is selected', (selected) => {
    expect(getAddTargetFolder(selected, folders)).toBe('');
  });
});

describe('getFolderAndAncestors', () => {
  test('lists a folder with its ancestors, outermost first', () => {
    expect(getFolderAndAncestors('a/b/c')).toEqual(['a', 'a/b', 'a/b/c']);
  });

  test('is empty for the root', () => {
    expect(getFolderAndAncestors('')).toEqual([]);
  });
});

describe('resolveCandidatePath', () => {
  test('uses the file name for a file picked on its own', () => {
    expect(resolveCandidatePath(new File(['x'], 'a.md'))).toBe('a.md');
  });

  test('uses the relative path when a folder was chosen, with forward slashes', () => {
    const file = new File(['x'], 'a.md');
    Object.defineProperty(file, 'webkitRelativePath', { value: 'docs\\sub\\a.md' });

    expect(resolveCandidatePath(file)).toBe('docs/sub/a.md');
  });
});

describe('buildDuplicatePath', () => {
  test('numbers a copy before the extension', () => {
    expect(buildDuplicatePath('docs/notes.txt', new Set(['docs/notes.txt']))).toBe('docs/notes (1).txt');
  });

  test('skips numbers that are taken', () => {
    const taken = new Set(['notes.txt', 'notes (1).txt', 'notes (2).txt']);

    expect(buildDuplicatePath('notes.txt', taken)).toBe('notes (3).txt');
  });

  test('numbers a name without an extension', () => {
    expect(buildDuplicatePath('LICENSE', new Set(['LICENSE']))).toBe('LICENSE (1)');
  });

  test('treats a leading dot as part of the name, not an extension', () => {
    expect(buildDuplicatePath('.env', new Set(['.env']))).toBe('.env (1)');
  });
});

describe('validateUploadCandidates', () => {
  const candidate = (id: string, path: string) => ({ id, path, file: new File(['x'], 'f') });

  test('has no entry for a candidate that is fine', () => {
    expect(validateUploadCandidates([candidate('1', 'docs/a.md')]).size).toBe(0);
  });

  test('rejects the root manifest', () => {
    expect(validateUploadCandidates([candidate('1', 'SKILL.md')]).get('1')).toBe(UploadError.Manifest);
  });

  test('allows a file named like the manifest inside a folder', () => {
    expect(validateUploadCandidates([candidate('1', 'nested/SKILL.md')]).size).toBe(0);
  });

  test.each(['a;b.txt', 'a%b.txt', 'docs/a\\b.txt'])('rejects forbidden characters in %s', (path) => {
    expect(validateUploadCandidates([candidate('1', path)]).get('1')).toBe(UploadError.InvalidName);
  });

  test('rejects a name over the length limit', () => {
    expect(validateUploadCandidates([candidate('1', `${'x'.repeat(161)}.md`)]).get('1')).toBe(UploadError.NameTooLong);
  });

  describe('file size', () => {
    const sized = (id: string, size: number) => {
      const file = new File(['x'], 'f');
      Object.defineProperty(file, 'size', { value: size });
      return { id, path: `${id}.md`, file };
    };

    test('rejects a file over the limit', () => {
      expect(validateUploadCandidates([sized('1', 1048577)]).get('1')).toBe(UploadError.TooLarge);
    });

    test('accepts a file of exactly the limit and one under it', () => {
      expect(validateUploadCandidates([sized('1', 1048576), sized('2', 10)]).size).toBe(0);
    });

    test('flags only the oversized row', () => {
      const errors = validateUploadCandidates([sized('1', 2000000), sized('2', 10)]);

      expect(errors.get('1')).toBe(UploadError.TooLarge);
      expect(errors.has('2')).toBe(false);
    });
  });

  test('rejects the second of two candidates with the same path', () => {
    const errors = validateUploadCandidates([candidate('1', 'a.md'), candidate('2', 'a.md')]);

    expect(errors.has('1')).toBe(false);
    expect(errors.get('2')).toBe(UploadError.DuplicateInBatch);
  });
});
