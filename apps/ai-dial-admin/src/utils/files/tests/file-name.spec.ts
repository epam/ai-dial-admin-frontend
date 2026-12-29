import { describe, expect, test } from 'vitest';

import { isValidFileName, isValidFolderName, sanitizeFileName, sanitizeFolderName } from '../file-name';

describe('Files naming', () => {
  test.each([
    ['my:report;2026.pdf', 'my_report_2026.pdf'],
    ['archive..tar', 'archive.tar'],
    ['.gitignore', '.gitignore'],
    ['plain.txt', 'plain.txt'],
  ])('sanitizes %s like Chat', (name, expected) => {
    expect(sanitizeFileName(name)).toBe(expected);
  });

  test('truncates at a UTF-8 boundary and keeps the extension', () => {
    const result = sanitizeFileName(`${'文'.repeat(100)}.pdf`);
    expect(new TextEncoder().encode(result).length).toBeLessThanOrEqual(255);
    expect(result.endsWith('.pdf')).toBe(true);
    expect(isValidFileName(result)).toBe(true);
  });

  test.each([',', ';', '&', '=', '%'])('sanitizes issue character %s', (character) => {
    const name = sanitizeFileName(`a${character}b.txt`);
    expect(name).toBe('a_b.txt');
    expect(isValidFileName(name)).toBe(true);
  });

  test('rejects a name whose unchanged extension still contains a forbidden character', () => {
    expect(isValidFileName(sanitizeFileName('file.txt;'))).toBe(false);
  });

  test.each(['.', '..', 'a{b.txt', 'a/b.txt', 'a\u0001.txt', 'file.'])('rejects invalid name %s', (name) => {
    expect(isValidFileName(name)).toBe(false);
  });

  test('replaces forbidden folder symbols', () => {
    expect(sanitizeFolderName('a;b')).toBe('a_b');
  });

  test('validates folder names using the Chat character limit and marker restriction', () => {
    expect(isValidFolderName('文'.repeat(100))).toBe(true);
    expect(isValidFolderName('a'.repeat(256))).toBe(false);
    expect(isValidFolderName('.dial_folder')).toBe(false);
  });
});
