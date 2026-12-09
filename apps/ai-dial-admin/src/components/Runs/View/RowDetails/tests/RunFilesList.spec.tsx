import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { RunFileRef, RunFileRefKind } from '@/src/components/Runs/Details/RowDetails/models';
import { ApiRoute } from '@/src/constants/api-routes';
import { RunsI18nKey } from '@/src/constants/i18n';
import RunFilesList from '../RunFilesList';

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

describe('RunFilesList', () => {
  test('renders each file and marks the selected one', () => {
    render(<RunFilesList files={files} selectedHref={files[1].href} onSelect={vi.fn()} onSelectPage={vi.fn()} />);

    expect(screen.getByRole('list', { name: RunsI18nKey.FilesListLabel })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /b\.pptx/ })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: /a\.pdf/ })).not.toHaveAttribute('aria-current');
  });

  test('renders a page list under a multi-page file and marks the selected page', () => {
    render(
      <RunFilesList
        files={files}
        selectedHref={files[0].href}
        selectedPage={18}
        onSelect={vi.fn()}
        onSelectPage={vi.fn()}
      />,
    );

    expect(screen.getByRole('list', { name: RunsI18nKey.FilePagesListLabel })).toBeInTheDocument();
    // `t()` returns the key as-is, so every page button shares that name; assert by order.
    const pageButtons = screen.getAllByRole('button', { name: RunsI18nKey.FilePageLabel });
    expect(pageButtons).toHaveLength(3);
    expect(pageButtons[1]).toHaveAttribute('aria-current', 'true');
    expect(pageButtons[0]).not.toHaveAttribute('aria-current');
  });

  test('does not render a page list for a single-page file', () => {
    const singlePage: RunFileRef[] = [
      {
        href: 'files/public/solo.pdf',
        fileName: 'solo.pdf',
        extension: '.pdf',
        kind: RunFileRefKind.Core,
        corePath: 'public/solo.pdf',
        pages: [3],
      },
    ];

    render(
      <RunFilesList
        files={singlePage}
        selectedHref={singlePage[0].href}
        selectedPage={3}
        onSelect={vi.fn()}
        onSelectPage={vi.fn()}
      />,
    );

    expect(screen.queryByRole('list', { name: RunsI18nKey.FilePagesListLabel })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /solo\.pdf/ })).toHaveAttribute('aria-current', 'true');
  });

  test('notifies when a file is selected', async () => {
    const onSelect = vi.fn();
    render(
      <RunFilesList
        files={files}
        selectedHref={files[0].href}
        selectedPage={19}
        onSelect={onSelect}
        onSelectPage={vi.fn()}
      />,
    );

    await userEvent.setup().click(screen.getByRole('button', { name: /b\.pptx/ }));

    expect(onSelect).toHaveBeenCalledWith(files[1]);
  });

  test('notifies when a page is selected', async () => {
    const onSelectPage = vi.fn();
    render(
      <RunFilesList
        files={files}
        selectedHref={files[0].href}
        selectedPage={19}
        onSelect={vi.fn()}
        onSelectPage={onSelectPage}
      />,
    );

    await userEvent.setup().click(screen.getAllByRole('button', { name: RunsI18nKey.FilePageLabel })[1]);

    expect(onSelectPage).toHaveBeenCalledWith(files[0], 18);
  });

  test('opens the download URL in a new tab for the whole file', async () => {
    const open = vi.fn();
    vi.stubGlobal('open', open);
    render(
      <RunFilesList
        files={files}
        selectedHref={files[0].href}
        selectedPage={19}
        onSelect={vi.fn()}
        onSelectPage={vi.fn()}
      />,
    );

    // `t()` is mocked to return the key as-is, so every download control shares that name.
    await userEvent.setup().click(screen.getAllByRole('button', { name: RunsI18nKey.DownloadFile })[0]);

    expect(open).toHaveBeenCalledWith(
      `${ApiRoute.FilesDownload}?path=${encodeURIComponent('public/a.pdf')}`,
      '_blank',
      'noopener,noreferrer',
    );
  });
});
