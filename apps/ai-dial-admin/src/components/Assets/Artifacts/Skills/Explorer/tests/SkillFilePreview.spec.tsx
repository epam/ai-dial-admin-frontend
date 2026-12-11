import { render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import userEvent from '@testing-library/user-event';
import { MockInstance, afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ApiRoute } from '@/src/constants/api-routes';
import { SkillExplorerI18nKey } from '@/src/constants/i18n';
import SkillFilePreview from '../SkillFilePreview';

vi.mock('@/src/components/Runs/View/RowDetails/configure-pdf-worker', () => ({ configurePdfWorker: vi.fn() }));

const SKILL = 'public/skills/my-skill';
const PREVIEW_URL = (filePath: string) =>
  `${ApiRoute.SkillsPreview}?path=${encodeURIComponent(SKILL)}&filePath=${encodeURIComponent(filePath)}`;

const renderPreview = (path: string, stagedFile?: File) =>
  render(<SkillFilePreview path={path} skillPath={SKILL} stagedFile={stagedFile} />);

// The shared stub of the attachment canvas (test-setup.tsx) reports the content it was given as data attributes.
const findCanvas = () => screen.findByTestId('attachment-canvas-body');
const getCanvas = () => screen.getByTestId('attachment-canvas-body');

let createObjectUrl: MockInstance<typeof URL.createObjectURL>;
let revokeObjectUrl: MockInstance<typeof URL.revokeObjectURL>;

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
  createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:staged');
  revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
});

afterEach(() => {
  createObjectUrl.mockRestore();
  revokeObjectUrl.mockRestore();
});

describe('SkillFilePreview — saved files', () => {
  test('gives the canvas the Markdown text of a saved file read from the preview route', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response('# Title'));
    renderPreview('docs/guide.md');

    const canvas = await findCanvas();
    expect(canvas.dataset.contentType).toBe('markdown');
    expect(canvas.dataset.text).toBe('# Title');
    expect(canvas.dataset.fileName).toBe('guide.md');
    expect(fetch).toHaveBeenCalledWith(PREVIEW_URL('docs/guide.md'));
  });

  test('gives the canvas parsed JSON', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response('{"a":1}'));
    renderPreview('data.json');

    const canvas = await findCanvas();
    expect(canvas.dataset.contentType).toBe('json');
    expect(canvas.dataset.value).toBe('{"a":1}');
  });

  test('gives the canvas source code with its language', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response('print(1)'));
    renderPreview('scripts/run.py');

    const canvas = await findCanvas();
    expect(canvas.dataset.contentType).toBe('code');
    expect(canvas.dataset.language).toBe('py');
  });

  test('gives the canvas the preview URL of an image without reading it', () => {
    renderPreview('assets/logo.png');

    expect(getCanvas().dataset.contentType).toBe('image');
    expect(getCanvas().dataset.url).toBe(PREVIEW_URL('assets/logo.png'));
    expect(fetch).not.toHaveBeenCalled();
  });

  test.each([
    ['docs/paper.pdf', 'pdf'],
    ['docs/report.docx', 'ooxml'],
    ['audio/clip.mp3', 'audio'],
  ])('gives the canvas the preview URL of %s as %s', (path, type) => {
    renderPreview(path);

    expect(getCanvas().dataset.contentType).toBe(type);
    expect(getCanvas().dataset.url).toBe(PREVIEW_URL(path));
  });

  test('shows a saved HTML page from its source, not by framing the preview route', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response('<h1>Hi</h1>'));
    renderPreview('site/index.html');

    const frame = await screen.findByTitle(SkillExplorerI18nKey.HtmlPreviewTitle);
    expect(frame.getAttribute('srcdoc')).toBe('<h1>Hi</h1>');
    expect(frame.getAttribute('sandbox')).toBe('');
    expect(frame.getAttribute('src')).toBeNull();
    expect(screen.queryByTestId('attachment-canvas-body')).toBeNull();
  });

  test('says the preview is not available for a type it cannot show, with no download action', () => {
    renderPreview('bundle.zip');

    expect(screen.getByText(SkillExplorerI18nKey.PreviewUnavailable)).toBeTruthy();
    expect(screen.queryByTestId('attachment-canvas-body')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  test('says the preview is not available for a text file over the size limit', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response('big', { headers: { 'content-length': String(5 * 1024 * 1024) } }));
    renderPreview('big.txt');

    expect(await screen.findByText(SkillExplorerI18nKey.PreviewUnavailable)).toBeTruthy();
  });

  test('gives the canvas an error when the read fails, and reads again on retry', async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValueOnce(new Response('no', { status: 500 }));
    renderPreview('notes.txt');

    expect((await findCanvas()).dataset.contentType).toBe('error');

    vi.mocked(fetch).mockResolvedValueOnce(new Response('now fine'));
    await user.click(screen.getByRole('button', { name: 'canvas-retry' }));

    await vi.waitFor(() => expect(getCanvas().dataset.text).toBe('now fine'));
    expect(vi.mocked(fetch).mock.calls[1][0]).toContain('&retry=1');
  });

  test('gives the canvas an error when the request throws', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('offline'));
    renderPreview('notes.txt');

    expect((await findCanvas()).dataset.contentType).toBe('error');
  });

  test('a retry changes the URL of a URL-loaded file so the canvas loads it again', async () => {
    const user = userEvent.setup();
    renderPreview('assets/logo.png');

    await user.click(screen.getByRole('button', { name: 'canvas-retry' }));

    expect(getCanvas().dataset.url).toBe(`${PREVIEW_URL('assets/logo.png')}&retry=1`);
  });
});

describe('SkillFilePreview — staged files', () => {
  test('shows a staged text file from memory without calling Core', async () => {
    renderPreview('docs/a.md', new File(['# staged'], 'a.md'));

    expect((await findCanvas()).dataset.text).toBe('# staged');
    expect(fetch).not.toHaveBeenCalled();
  });

  test('shows a staged image through an object URL and releases it on unmount', () => {
    const { unmount } = renderPreview('logo.png', new File(['x'], 'logo.png'));

    expect(getCanvas().dataset.url).toBe('blob:staged');

    unmount();
    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:staged');
  });

  test('shows a staged HTML page from its source without calling Core', async () => {
    renderPreview('page.html', new File(['<b>staged</b>'], 'page.html'));

    const frame = await screen.findByTitle(SkillExplorerI18nKey.HtmlPreviewTitle);
    expect(frame.getAttribute('srcdoc')).toBe('<b>staged</b>');
    expect(frame.getAttribute('sandbox')).toBe('');
    expect(fetch).not.toHaveBeenCalled();
  });

  test('gives the viewer a staged PDF as the File itself, because the page cannot fetch an object URL', async () => {
    const user = userEvent.setup();
    renderPreview('paper.pdf', new File(['%PDF-1.4 body'], 'paper.pdf'));

    expect(getCanvas().dataset.url).toBe('blob:staged');
    await user.click(screen.getByRole('button', { name: 'canvas-load-pdf' }));

    await vi.waitFor(() =>
      expect(screen.getByRole('button', { name: 'canvas-load-pdf' }).dataset.loadedSize).toBe('13'),
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  test('does not give a saved PDF a custom loader, so the viewer fetches it', () => {
    renderPreview('paper.pdf');

    expect(screen.queryByRole('button', { name: 'canvas-load-pdf' })).toBeNull();
  });

  test.each(['report.docx', 'clip.mp3'])(
    'does not show a staged %s, which the page cannot load from an object URL',
    (name) => {
      renderPreview(name, new File(['x'], name));

      expect(screen.getByText(SkillExplorerI18nKey.PreviewUnavailable)).toBeTruthy();
      expect(createObjectUrl).not.toHaveBeenCalled();
    },
  );

  test('keeps a staged image usable under React Strict Mode, which runs effect cleanups an extra time', () => {
    let counter = 0;
    createObjectUrl.mockImplementation(() => `blob:staged-${++counter}`);

    render(
      <StrictMode>
        <SkillFilePreview path="logo.png" skillPath={SKILL} stagedFile={new File(['x'], 'logo.png')} />
      </StrictMode>,
    );

    const shownUrl = getCanvas().dataset.url as string;
    expect(revokeObjectUrl).not.toHaveBeenCalledWith(shownUrl);
  });
});
