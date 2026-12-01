import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { RunFileRef, RunFileRefKind } from '@/src/components/Runs/Details/RowDetails/models';
import { ApiRoute } from '@/src/constants/api-routes';
import { RunsI18nKey } from '@/src/constants/i18n';
import RunFilesModal from '../RunFilesModal';

const files: RunFileRef[] = [
  {
    href: 'files/public/a.pdf',
    fileName: 'a.pdf',
    extension: '.pdf',
    kind: RunFileRefKind.Core,
    corePath: 'public/a.pdf',
    pages: [19, 18, 20],
  },
  {
    href: 'files/public/b.pptx',
    fileName: 'b.pptx',
    extension: '.pptx',
    kind: RunFileRefKind.Core,
    corePath: 'public/b.pptx',
  },
];

const mockStatOk = () => {
  fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (url.includes('/api/files/stat')) {
      return new Response(null, { status: 204 });
    }
    return new Response('', { status: 200 });
  });
};

describe('RunFilesModal', () => {
  beforeEach(() => {
    fetchMock.resetMocks();
    mockStatOk();
  });

  test('opens with the field label, the file list, and the first file page in the canvas', async () => {
    render(<RunFilesModal fieldLabel="documents" files={files} onClose={vi.fn()} />);

    expect(screen.getByRole('dialog', { name: 'documents' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: RunsI18nKey.FilePagesListLabel })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: RunsI18nKey.FilePageLabel })[0]).toHaveAttribute(
      'aria-current',
      'true',
    );

    const canvas = await screen.findByTestId('attachment-canvas-body');
    expect(canvas).toHaveAttribute('data-content-type', 'pdf');
    expect(canvas).toHaveAttribute('data-url', `${ApiRoute.FilesPreview}?path=${encodeURIComponent('public/a.pdf')}`);
    expect(canvas).toHaveAttribute('data-page', '19');
    expect(canvas).toHaveAttribute('data-file-name', 'a.pdf');
  });

  test('navigates the canvas to another page without changing the file URL', async () => {
    render(<RunFilesModal fieldLabel="documents" files={files} onClose={vi.fn()} />);

    await screen.findByTestId('attachment-canvas-body');
    await userEvent.setup().click(screen.getAllByRole('button', { name: RunsI18nKey.FilePageLabel })[1]);

    await waitFor(() => {
      expect(screen.getByTestId('attachment-canvas-body')).toHaveAttribute('data-page', '18');
    });
    expect(screen.getByTestId('attachment-canvas-body')).toHaveAttribute(
      'data-url',
      `${ApiRoute.FilesPreview}?path=${encodeURIComponent('public/a.pdf')}`,
    );
  });

  test('switches the canvas when another file is selected and resets the page', async () => {
    render(<RunFilesModal fieldLabel="documents" files={files} onClose={vi.fn()} />);

    await screen.findByTestId('attachment-canvas-body');
    await userEvent.setup().click(screen.getAllByRole('button', { name: RunsI18nKey.FilePageLabel })[2]);
    await waitFor(() => {
      expect(screen.getByTestId('attachment-canvas-body')).toHaveAttribute('data-page', '20');
    });

    await userEvent.setup().click(screen.getByRole('button', { name: /b\.pptx/ }));

    await waitFor(() => {
      expect(screen.getByTestId('attachment-canvas-body')).toHaveAttribute('data-content-type', 'ooxml');
    });
    expect(screen.getByTestId('attachment-canvas-body')).toHaveAttribute('data-file-name', 'b.pptx');
  });

  test('shows a loader while checking Core file existence, then the unavailable message', async () => {
    let releaseStat!: (response: Response) => void;
    const statGate = new Promise<Response>((resolve) => {
      releaseStat = resolve;
    });

    fetchMock.resetMocks();
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.includes('/api/files/stat')) {
        return statGate;
      }
      return new Response('', { status: 200 });
    });

    render(<RunFilesModal fieldLabel="context_urls" files={[files[0]]} onClose={vi.fn()} />);

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(RunsI18nKey.FilePreviewLoading);

    releaseStat(new Response(null, { status: 404 }));

    const canvas = await screen.findByTestId('attachment-canvas-body');
    expect(canvas).toHaveAttribute('data-content-type', 'error');
    expect(canvas).toHaveAttribute('data-label', RunsI18nKey.FilePreviewUnavailable);
    expect(screen.getByRole('status')).toBe(status);
    expect(status).toBeEmptyDOMElement();
  });

  test('closes from the close control', async () => {
    const onClose = vi.fn();
    render(<RunFilesModal fieldLabel="documents" files={files} onClose={onClose} />);

    await userEvent.setup().click(screen.getByRole('button', { name: /close/i }));

    expect(onClose).toHaveBeenCalledOnce();
  });
});
