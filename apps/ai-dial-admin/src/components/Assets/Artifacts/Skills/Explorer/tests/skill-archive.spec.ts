import { describe, expect, test } from 'vitest';
import { BlobWriter, TextReader, ZipWriter } from '@zip.js/zip.js';

import { ZipFixture } from '@/src/server/zip/tests/zip-fixtures';
import { extractSkillArchive } from '../skill-archive';

const archive = async (entries: Record<string, string>) => {
  const zip = new ZipFixture();
  Object.entries(entries).forEach(([path, content]) => zip.file(path, content));
  return new File([await zip.toArrayBuffer()], 'archive.zip', { type: 'application/zip' });
};

describe('extractSkillArchive', () => {
  test('preserves paths and file contents', async () => {
    const result = await extractSkillArchive(await archive({ 'top/lib/a.txt': 'hello', 'b.txt': 'world' }));
    expect(result.map((entry) => entry.path)).toEqual(['top/lib/a.txt', 'b.txt']);
    expect(await result[0].file.text()).toBe('hello');
    expect(result[0].file.type).toBe('text/plain');
  });

  test.each(['../outside.txt', '/absolute.txt', 'C:/outside.txt'])('rejects unsafe path %s', async (path) => {
    await expect(extractSkillArchive(await archive({ [path]: 'bad' }))).rejects.toThrow();
  });

  test('rejects an empty archive', async () => {
    await expect(extractSkillArchive(await archive({}))).rejects.toThrow();
  });

  test('rejects malformed archives', async () => {
    await expect(extractSkillArchive(new File(['invalid'], 'invalid.zip'))).rejects.toThrow();
  });

  test('rejects an entry with a corrupted checksum', async () => {
    const writer = new ZipWriter(new BlobWriter('application/zip'));
    await writer.add('file.txt', new TextReader('checksum-test-content'), { level: 0 });
    const bytes = new Uint8Array(await (await writer.close()).arrayBuffer());
    const content = new TextEncoder().encode('checksum-test-content');
    const position = bytes.findIndex(
      (value, index) => value === content[0] && content.every((byte, offset) => bytes[index + offset] === byte),
    );
    expect(position).toBeGreaterThan(-1);
    bytes[position] ^= 1;
    await expect(extractSkillArchive(new File([bytes], 'corrupt.zip'))).rejects.toThrow();
  });

  test('rejects an archive exceeding the input size limit', async () => {
    await expect(extractSkillArchive(new File([new Uint8Array(25 * 1024 * 1024 + 1)], 'large.zip'))).rejects.toThrow();
  });

  test('rejects an entry exceeding the inflated size limit', async () => {
    await expect(
      extractSkillArchive(await archive({ 'large.txt': 'x'.repeat(10 * 1024 * 1024 + 1) })),
    ).rejects.toThrow();
  });

  test('rejects symbolic links', async () => {
    const writer = new ZipWriter(new BlobWriter('application/zip'));
    await writer.add('link', new TextReader('target'), { unixMode: 0o120777 });
    const blob = await writer.close();
    await expect(extractSkillArchive(new File([await blob.arrayBuffer()], 'link.zip'))).rejects.toThrow();
  });
});
