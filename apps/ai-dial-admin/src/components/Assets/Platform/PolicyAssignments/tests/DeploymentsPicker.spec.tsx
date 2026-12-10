import { render, screen } from '@testing-library/react';
import { GridApi, GridOptions } from 'ag-grid-community';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import DeploymentsPicker from '@/src/components/Assets/Platform/PolicyAssignments/DeploymentsPicker';

interface GridViewProps {
  rowData?: { id: string; label: string }[];
  columnDefs?: { headerName?: string }[];
  additionalGridOptions?: GridOptions;
}

let capturedGridProps: GridViewProps | undefined;

vi.mock('@/src/components/Grid/GridView/GridView', () => ({
  default: (props: GridViewProps) => {
    capturedGridProps = props;
    return <section aria-label="deployments-grid" />;
  },
}));

const createApi = (selected: string[], names = ['m1', 'm2', 'm3']) => {
  const setSelected = vi.fn();
  const api = {
    refreshCells: vi.fn(),
    getSelectedRows: () => selected.map((id) => ({ id })),
    forEachNode: (callback: (node: unknown) => void) =>
      names.forEach((name) =>
        callback({ data: { id: name }, setSelected: (isSelected: boolean) => setSelected(name, isSelected) }),
      ),
  } as unknown as GridApi;
  return { api, setSelected };
};

const renderPicker = (selected: string[] = [], onChange = vi.fn()) => {
  render(<DeploymentsPicker names={['m1', 'm2', 'm3']} selected={selected} onChange={onChange} />);
  return { onChange };
};

describe('DeploymentsPicker', () => {
  beforeEach(() => {
    capturedGridProps = undefined;
  });

  test('lists one row per model under a Name column', () => {
    renderPicker();

    expect(screen.getByRole('region', { name: 'deployments-grid' })).toBeInTheDocument();
    expect(capturedGridProps?.rowData).toEqual([
      { id: 'm1', label: 'm1' },
      { id: 'm2', label: 'm2' },
      { id: 'm3', label: 'm3' },
    ]);
    expect(capturedGridProps?.columnDefs?.[0].headerName).toBe('EntityFields.name');
  });

  test('shows no type column for plain names', () => {
    renderPicker();

    expect(capturedGridProps?.columnDefs).toHaveLength(1);
  });

  test('selects many rows without a built-in checkbox column', () => {
    renderPicker();

    expect(capturedGridProps?.additionalGridOptions?.rowSelection).toMatchObject({
      mode: 'multiRow',
      checkboxes: false,
    });
  });

  test('restores the given selection on the first render without reporting it', () => {
    const { onChange } = renderPicker(['m2']);
    const { api, setSelected } = createApi([]);

    capturedGridProps?.additionalGridOptions?.onFirstDataRendered?.({ api } as never);

    expect(setSelected).toHaveBeenCalledWith('m1', false);
    expect(setSelected).toHaveBeenCalledWith('m2', true);
    expect(setSelected).toHaveBeenCalledWith('m3', false);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('restores the selection again when the rows are replaced', () => {
    renderPicker(['m1']);
    const { api, setSelected } = createApi([]);

    capturedGridProps?.additionalGridOptions?.onRowDataUpdated?.({ api } as never);

    expect(setSelected).toHaveBeenCalledWith('m1', true);
  });

  test('reports the checked names when the user changes the selection', () => {
    const { onChange } = renderPicker();
    const { api } = createApi(['m1', 'm3']);

    capturedGridProps?.additionalGridOptions?.onSelectionChanged?.({ api, source: 'checkboxSelected' } as never);

    expect(onChange).toHaveBeenCalledWith(['m1', 'm3']);
    expect(api.refreshCells).toHaveBeenCalled();
  });

  test('ignores selection changes the grid makes itself through its api', () => {
    const { onChange } = renderPicker();
    const { api } = createApi(['m1']);

    capturedGridProps?.additionalGridOptions?.onSelectionChanged?.({ api, source: 'api' } as never);

    expect(onChange).not.toHaveBeenCalled();
    expect(api.refreshCells).toHaveBeenCalled();
  });

  test('shows a spinner instead of the grid while the models load', () => {
    render(<DeploymentsPicker names={[]} selected={[]} isLoading onChange={vi.fn()} />);

    expect(screen.queryByRole('region', { name: 'deployments-grid' })).not.toBeInTheDocument();
  });
});
