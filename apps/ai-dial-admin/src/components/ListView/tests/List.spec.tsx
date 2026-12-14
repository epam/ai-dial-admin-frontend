import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { ButtonsI18nKey } from '@/src/constants/i18n';
import ListEntities from '../List';

const { gridProps } = vi.hoisted(() => ({ gridProps: vi.fn() }));
vi.mock('@/src/components/Grid/GridView/GridView', () => ({
  default: (props: unknown) => {
    gridProps(props);
    return <div>Grid content</div>;
  },
}));

describe('ListEntities', () => {
  const renderList = () =>
    render(<ListEntities listLabel="Models" isEnableColumnPanel rowData={[{ id: 'model-1' }]} columnDefs={[]} />);

  test('names the Columns button by its label so it stays announced when the label is hidden on mobile', () => {
    renderList();

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Columns })).toHaveAttribute('aria-pressed', 'false');
  });

  test('toggles the pressed state of the Columns button on click', async () => {
    const user = userEvent.setup();
    renderList();

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Columns }));

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Columns })).toHaveAttribute('aria-pressed', 'true');
  });

  test('renders the list without a card surface of its own', () => {
    renderList();

    const root = screen.getByRole('heading', { level: 1, name: 'Models' }).closest('.size-full');
    expect(root).not.toHaveClass('bg-layer-raised');
    expect(root).not.toHaveClass('rounded');
  });

  test('uses the new page header, surface and row height only when opted in', () => {
    render(
      <ListEntities
        isListingPage
        listLabel="Models"
        rowData={[{ id: 'model-1' }]}
        columnDefs={[]}
        additionalGridOptions={{ rowHeight: 40 }}
      />,
    );

    expect(screen.getByRole('banner')).toHaveClass('h-16', 'px-6');
    expect(screen.getByText('Grid content').closest('.bg-layer-raised-subtle')).toHaveClass('shadow-md');
    expect(gridProps).toHaveBeenLastCalledWith(expect.objectContaining({ additionalGridOptions: { rowHeight: 56 } }));
    expect(gridProps).toHaveBeenLastCalledWith(expect.objectContaining({ gridClassName: 'listing-page-grid' }));
  });

  test('keeps the Columns control and page actions in the header before source tabs', () => {
    render(
      <ListEntities
        isListingPage
        isEnableColumnPanel
        listLabel="Usage Log"
        rowData={[{ id: 'row' }]}
        columnDefs={[]}
        pageTabs={<div>Source tabs</div>}
      >
        <button>Refresh</button>
      </ListEntities>,
    );

    const header = screen.getByRole('banner');
    expect(header).toContainElement(screen.getByRole('button', { name: ButtonsI18nKey.Columns }));
    expect(header).toContainElement(screen.getByRole('button', { name: 'Refresh' }));
    expect(header.nextElementSibling).toHaveTextContent('Source tabs');
  });

  test('preserves the row height of an embedded grid', () => {
    render(
      <ListEntities
        listLabel="Details"
        rowData={[{ id: 'row' }]}
        columnDefs={[]}
        additionalGridOptions={{ rowHeight: 40 }}
      />,
    );

    expect(gridProps).toHaveBeenLastCalledWith(expect.objectContaining({ additionalGridOptions: { rowHeight: 40 } }));
    expect(gridProps).toHaveBeenLastCalledWith(expect.objectContaining({ gridClassName: undefined }));
  });

  test('leaves the Analytics audit grid unchanged inside a listing page', () => {
    render(
      <ListEntities
        isListingPage
        isGridUnchanged
        listLabel="Activity"
        rowData={[{ id: 'row' }]}
        columnDefs={[]}
        additionalGridOptions={{ rowHeight: 64 }}
      />,
    );

    expect(gridProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ gridClassName: undefined, additionalGridOptions: { rowHeight: 64 } }),
    );
  });
});
