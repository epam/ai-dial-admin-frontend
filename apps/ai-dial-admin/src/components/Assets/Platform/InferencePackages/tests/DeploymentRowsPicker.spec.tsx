import { render, screen } from '@testing-library/react';
import { GridApi, GridOptions } from 'ag-grid-community';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { DeploymentKind } from '@/src/components/Assets/Platform/InferencePackages/constants';
import DeploymentRowsPicker from '@/src/components/Assets/Platform/InferencePackages/DeploymentRowsPicker';
import { DeploymentRow } from '@/src/components/Assets/Platform/InferencePackages/models';
import { InferencePackagesI18nKey } from '@/src/constants/i18n';

interface TestColumn {
  field?: string;
  headerName?: string;
  valueFormatter?: (params: { value?: DeploymentKind }) => string;
}

interface GridViewProps {
  rowData?: DeploymentRow[];
  columnDefs?: TestColumn[];
  additionalGridOptions?: GridOptions;
  getRowId?: (params: { data: DeploymentRow }) => string;
}

let capturedGridProps: GridViewProps | undefined;

vi.mock('@/src/components/Grid/GridView/GridView', () => ({
  default: (props: GridViewProps) => {
    capturedGridProps = props;
    return <section aria-label="deployments-grid" />;
  },
}));

const ROWS: DeploymentRow[] = [
  { id: 'm1', label: 'm1', kind: DeploymentKind.Model },
  { id: 'aliases/public/strong', label: 'strong', kind: DeploymentKind.Alias },
];

const createApi = (selectedIds: string[]) => {
  const setSelected = vi.fn();
  const api = {
    refreshCells: vi.fn(),
    getSelectedRows: () => selectedIds.map((id) => ({ id })),
    forEachNode: (callback: (node: unknown) => void) =>
      ROWS.forEach((row) =>
        callback({ data: row, setSelected: (isSelected: boolean) => setSelected(row.id, isSelected) }),
      ),
  } as unknown as GridApi;
  return { api, setSelected };
};

const renderPicker = (selected: string[] = [], onChange = vi.fn()) => {
  render(<DeploymentRowsPicker rows={ROWS} selected={selected} onChange={onChange} />);
  return { onChange };
};

describe('DeploymentRowsPicker', () => {
  beforeEach(() => {
    capturedGridProps = undefined;
  });

  test('lists the rows under a Name and a Type column, keyed by the stored id', () => {
    renderPicker();

    expect(screen.getByRole('region', { name: 'deployments-grid' })).toBeInTheDocument();
    expect(capturedGridProps?.rowData).toEqual(ROWS);
    expect(capturedGridProps?.columnDefs?.map((column) => column.field)).toEqual(['label', 'kind']);
    expect(capturedGridProps?.columnDefs?.[1].headerName).toBe(InferencePackagesI18nKey.DeploymentType);
    expect(capturedGridProps?.getRowId?.({ data: ROWS[1] })).toBe('aliases/public/strong');
  });

  test('writes the type as a word, not a colour', () => {
    renderPicker();
    const format = capturedGridProps?.columnDefs?.[1].valueFormatter;

    expect(format?.({ value: DeploymentKind.Model })).toBe(InferencePackagesI18nKey.DeploymentModel);
    expect(format?.({ value: DeploymentKind.Alias })).toBe(InferencePackagesI18nKey.DeploymentAlias);
    expect(format?.({ value: undefined })).toBe('');
  });

  test('restores the checked ids without reporting them', () => {
    const { onChange } = renderPicker(['aliases/public/strong']);
    const { api, setSelected } = createApi([]);

    capturedGridProps?.additionalGridOptions?.onFirstDataRendered?.({ api } as never);

    expect(setSelected).toHaveBeenCalledWith('m1', false);
    expect(setSelected).toHaveBeenCalledWith('aliases/public/strong', true);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('reports the ids, not the labels, when the user changes the selection', () => {
    const { onChange } = renderPicker();
    const { api } = createApi(['aliases/public/strong']);

    capturedGridProps?.additionalGridOptions?.onSelectionChanged?.({ api, source: 'checkboxSelected' } as never);

    expect(onChange).toHaveBeenCalledWith(['aliases/public/strong']);
  });

  test('ignores selection changes the grid makes itself through its api', () => {
    const { onChange } = renderPicker();
    const { api } = createApi(['m1']);

    capturedGridProps?.additionalGridOptions?.onSelectionChanged?.({ api, source: 'api' } as never);

    expect(onChange).not.toHaveBeenCalled();
  });

  test('shows a spinner instead of the grid while loading', () => {
    render(<DeploymentRowsPicker rows={[]} selected={[]} isLoading onChange={vi.fn()} />);

    expect(screen.queryByRole('region', { name: 'deployments-grid' })).not.toBeInTheDocument();
  });
});
