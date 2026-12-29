import { describe, expect, test, vi } from 'vitest';
import { ZipFixture } from '@/src/server/zip/tests/zip-fixtures';

import { ServerActionResponse } from '@/src/models/server-action';
import { importPlainFiles, importZipFile, InvalidImportZipError } from '../import';

const file = (name: string, content = 'data') => new File([content], name, { type: 'text/plain' });

describe('Server :: Files :: import :: importPlainFiles', () => {
  test('sanitizes before sending the destination and preserves the original file', async () => {
    const upload = vi.fn().mockResolvedValue({ success: true } as ServerActionResponse);
    const original = file('a;b.txt', 'content');

    const result = await importPlainFiles([original], 'folder/', upload, 5);

    expect(upload).toHaveBeenCalledWith('folder/a_b.txt', original);
    expect(result.importResults).toEqual([{ targetPath: 'folder/a_b.txt', sourcePath: 'a;b.txt', status: 'success' }]);
  });

  test('does not overwrite a second plain file with the same sanitized name', async () => {
    const upload = vi.fn().mockResolvedValue({ success: true } as ServerActionResponse);
    const result = await importPlainFiles([file('a;b.txt'), file('a_b.txt')], 'folder/', upload, 5);
    expect(upload).toHaveBeenCalledTimes(1);
    expect(result.importResults.map((item) => item.status)).toEqual(['success', 'failure']);
  });

  test('reports names that remain invalid after sanitization without uploading', async () => {
    const upload = vi.fn();
    const result = await importPlainFiles([file('file.txt;')], 'folder/', upload, 5);
    expect(upload).not.toHaveBeenCalled();
    expect(result.importResults[0]).toMatchObject({ status: 'failure', error: 'Invalid or duplicate file name' });
  });

  test('uploads directly to the nested unit root', async () => {
    const upload = vi.fn().mockResolvedValue({ success: true } as ServerActionResponse);

    await importPlainFiles([file('a.txt')], 'public/Acme/Risk/', upload, 5);

    expect(upload).toHaveBeenCalledWith('public/Acme/Risk/a.txt', expect.any(File));
  });

  test('uploads every file and reports success', async () => {
    const upload = vi.fn().mockResolvedValue({ success: true } as ServerActionResponse);

    const result = await importPlainFiles([file('a.txt'), file('b.txt')], 'folder/', upload, 5);

    expect(upload).toHaveBeenCalledTimes(2);
    expect(upload).toHaveBeenNthCalledWith(1, 'folder/a.txt', expect.any(File));
    expect(result.importResults).toEqual([
      { targetPath: 'folder/a.txt', status: 'success' },
      { targetPath: 'folder/b.txt', status: 'success' },
    ]);
  });

  test('classifies a 412 precondition-failed response as skipped, not failure', async () => {
    const upload = vi.fn().mockResolvedValue({ success: false, status: 412 } as ServerActionResponse);

    const result = await importPlainFiles([file('a.txt')], 'folder/', upload, 5);

    expect(result.importResults).toEqual([{ targetPath: 'folder/a.txt', status: 'skipped' }]);
  });

  test('aborts the batch after N consecutive failures', async () => {
    const upload = vi
      .fn()
      .mockResolvedValue({ success: false, status: 500, errorMessage: 'boom' } as ServerActionResponse);

    const result = await importPlainFiles(
      [file('a.txt'), file('b.txt'), file('c.txt'), file('d.txt')],
      'folder/',
      upload,
      2,
    );

    expect(upload).toHaveBeenCalledTimes(2);
    expect(result.importResults).toHaveLength(2);
    expect(result.importResults.every((r) => r.status === 'failure')).toBe(true);
  });

  test('a success mid-batch resets the consecutive-failure counter', async () => {
    const upload = vi
      .fn()
      .mockResolvedValueOnce({ success: false, status: 500, errorMessage: 'boom' } as ServerActionResponse)
      .mockResolvedValueOnce({ success: true } as ServerActionResponse)
      .mockResolvedValueOnce({ success: false, status: 500, errorMessage: 'boom' } as ServerActionResponse)
      .mockResolvedValueOnce({ success: false, status: 500, errorMessage: 'boom' } as ServerActionResponse);

    const result = await importPlainFiles(
      [file('a.txt'), file('b.txt'), file('c.txt'), file('d.txt')],
      'folder/',
      upload,
      2,
    );

    expect(upload).toHaveBeenCalledTimes(4);
    expect(result.importResults.map((r) => r.status)).toEqual(['failure', 'success', 'failure', 'failure']);
  });
});

describe('Server :: Files :: import :: importZipFile', () => {
  const buildZip = async (entries: Record<string, string>) => {
    const zip = new ZipFixture();
    Object.entries(entries).forEach(([path, content]) => zip.file(path, content));
    const buffer = await zip.toArrayBuffer();
    return new File([buffer], 'archive.zip', { type: 'application/zip' });
  };

  test('sanitizes archive paths and reports the original and destination', async () => {
    const upload = vi.fn().mockResolvedValue({ success: true } as ServerActionResponse);
    const zipFile = await buildZip({ 'files/a;b/c;d.txt': 'content' });
    const result = await importZipFile(zipFile, 'folder/', upload, 5);
    expect(upload).toHaveBeenCalledWith('folder/a_b/c_d.txt', expect.any(File));
    expect(result.importResults).toEqual([
      { sourcePath: 'a;b/c;d.txt', targetPath: 'folder/a_b/c_d.txt', status: 'success' },
    ]);
  });

  test('rejects both paths when distinct folders normalize to one folder', async () => {
    const upload = vi.fn().mockResolvedValue({ success: true } as ServerActionResponse);
    const zipFile = await buildZip({ 'files/a;b/one.txt': '1', 'files/a_b/two.txt': '2' });
    const result = await importZipFile(zipFile, 'folder/', upload, 5);
    expect(upload).not.toHaveBeenCalled();
    expect(result.importResults.map((item) => item.status)).toEqual(['failure', 'failure']);
  });

  test('rejects later entries colliding after sanitization', async () => {
    const upload = vi.fn().mockResolvedValue({ success: true } as ServerActionResponse);
    const zipFile = await buildZip({ 'files/a;b.txt': '1', 'files/a_b.txt': '2' });
    const result = await importZipFile(zipFile, 'folder/', upload, 5);
    expect(upload).toHaveBeenCalledTimes(1);
    expect(result.importResults.map((item) => item.status)).toEqual(['success', 'failure']);
  });

  test('rejects colliding sanitized names in flat import', async () => {
    const upload = vi.fn().mockResolvedValue({ success: true } as ServerActionResponse);
    const zipFile = await buildZip({ 'files/one/a;b.txt': '1', 'files/two/a_b.txt': '2' });
    const result = await importZipFile(zipFile, 'folder/', upload, 5, true);
    expect(upload).toHaveBeenCalledTimes(1);
    expect(result.importResults.map((item) => item.status)).toEqual(['success', 'failure']);
  });

  test('uses the sanitized target for existing-file conflicts', async () => {
    const upload = vi.fn().mockResolvedValue({ success: false, status: 412 } as ServerActionResponse);
    const zipFile = await buildZip({ 'files/a;b.txt': 'content' });
    const result = await importZipFile(zipFile, 'folder/', upload, 5);
    expect(upload).toHaveBeenCalledWith('folder/a_b.txt', expect.any(File));
    expect(result.importResults[0].status).toBe('skipped');
  });

  test.each([
    [true, 'public/Acme/Risk/report.pdf'],
    [false, 'public/Acme/Risk/sub/report.pdf'],
  ])('preserves nested unit destination with flatImport=%s', async (isFlatImport, expected) => {
    const upload = vi.fn().mockResolvedValue({ success: true } as ServerActionResponse);
    const zipFile = await buildZip({ 'files/sub/report.pdf': 'pdf-bytes' });

    await importZipFile(zipFile, 'public/Acme/Risk/', upload, 5, isFlatImport);

    expect(upload).toHaveBeenCalledWith(expected, expect.any(File));
  });

  test('uploads only entries under files/, inferring content type from filename', async () => {
    const upload = vi.fn().mockResolvedValue({ success: true } as ServerActionResponse);
    const zipFile = await buildZip({
      'files/doc.txt': 'hello',
      'files/sub/report.pdf': 'pdf-bytes',
      'not-files/outside.txt': 'should be ignored',
    });

    const result = await importZipFile(zipFile, 'folder/', upload, 5);

    expect(upload).toHaveBeenCalledTimes(2);
    const uploadedPaths = upload.mock.calls.map((call) => call[0]);
    expect(uploadedPaths).toEqual(expect.arrayContaining(['folder/doc.txt', 'folder/sub/report.pdf']));
    const uploadedFiles = upload.mock.calls.map((call) => call[1] as File);
    expect(uploadedFiles.find((f) => f.name === 'report.pdf')?.type).toBe('application/pdf');
    expect(result.importResults).toHaveLength(2);
  });

  test('reports a later entry mapping to an already-seen target path as a failure', async () => {
    const upload = vi.fn().mockResolvedValue({ success: true } as ServerActionResponse);
    const zipFile = await buildZip({ 'files/a/doc.txt': 'one', 'files/b/doc.txt': 'two' });

    const result = await importZipFile(zipFile, 'folder/', upload, 5, true);

    expect(upload).toHaveBeenCalledTimes(1);
    expect(result.importResults.map((r) => r.status)).toEqual(['success', 'failure']);
  });

  test('rejects an archive with no valid entries', async () => {
    const upload = vi.fn();
    const zipFile = await buildZip({ 'not-files/outside.txt': 'x' });

    await expect(importZipFile(zipFile, 'folder/', upload, 5)).rejects.toThrow(InvalidImportZipError);
    expect(upload).not.toHaveBeenCalled();
  });

  test('flattens nested archive paths into the destination folder when flatImport is true', async () => {
    const upload = vi.fn().mockResolvedValue({ success: true } as ServerActionResponse);
    const zipFile = await buildZip({
      'files/doc.txt': 'hello',
      'files/sub/report.pdf': 'pdf-bytes',
    });

    await importZipFile(zipFile, 'folder/', upload, 5, true);

    const uploadedPaths = upload.mock.calls.map((call) => call[0]);
    expect(uploadedPaths).toEqual(expect.arrayContaining(['folder/doc.txt', 'folder/report.pdf']));
  });

  test('a path-traversal entry inside the zip is silently excluded, not uploaded', async () => {
    const upload = vi.fn().mockResolvedValue({ success: true } as ServerActionResponse);
    const zipFile = await buildZip({
      'files/good.txt': 'ok',
      'files/../../escape.txt': 'malicious',
    });

    await importZipFile(zipFile, 'folder/', upload, 5);

    expect(upload).toHaveBeenCalledTimes(1);
    expect(upload).toHaveBeenCalledWith('folder/good.txt', expect.any(File));
  });
});
