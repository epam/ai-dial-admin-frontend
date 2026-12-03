import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import PackagePicker from '@/src/components/Assets/Platform/PolicyAssignments/PackagePicker';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';

interface GridProps {
  data: { name: string }[];
  columnDefs: { field: string; headerName: string }[];
  selectedId?: string;
  emptyTitle: string;
  isLoading?: boolean;
  isRadioInNameColumn?: boolean;
  onSelect: (item: { name: string }) => void;
}

vi.mock('@/src/components/Grid/GridView/RadioSelectGrid', () => ({
  default: ({ data, columnDefs, selectedId, emptyTitle, isLoading, isRadioInNameColumn, onSelect }: GridProps) => (
    <div>
      <span>columns:{columnDefs.map((column) => column.field).join(',')}</span>
      <span>radio-in-name:{String(isRadioInNameColumn)}</span>
      <span>selected:{selectedId ?? 'none'}</span>
      {isLoading && <span>loading</span>}
      {data.length === 0 && !isLoading && <span>{emptyTitle}</span>}
      {data.map((item) => (
        <button key={item.name} type="button" onClick={() => onSelect(item)}>
          {item.name}
        </button>
      ))}
    </div>
  ),
}));

const PACKAGES = [{ name: 'engineering', description: 'Eng models' }, { name: 'learning' }];

describe('PackagePicker', () => {
  test('lists every package in a name and description grid, none selected', () => {
    render(<PackagePicker packages={PACKAGES} onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'engineering' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'learning' })).toBeTruthy();
    expect(screen.getByText('columns:name,description')).toBeTruthy();
    expect(screen.getByText('selected:none')).toBeTruthy();
  });

  test('puts the single-choice radio in the name column, as the models grid puts its checkbox', () => {
    render(<PackagePicker packages={PACKAGES} onChange={vi.fn()} />);

    expect(screen.getByText('radio-in-name:true')).toBeTruthy();
  });

  test('passes the selected package to the grid', () => {
    render(<PackagePicker packages={PACKAGES} selected="learning" onChange={vi.fn()} />);

    expect(screen.getByText('selected:learning')).toBeTruthy();
  });

  test('reports the chosen package name', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<PackagePicker packages={PACKAGES} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'engineering' }));

    expect(onChange).toHaveBeenCalledWith('engineering');
  });

  test('shows an empty state when there are no packages', () => {
    render(<PackagePicker packages={[]} onChange={vi.fn()} />);

    expect(screen.getByText(PolicyAssignmentsI18nKey.NoPackages)).toBeTruthy();
  });

  test('shows no empty state while loading', () => {
    render(<PackagePicker packages={[]} isLoading onChange={vi.fn()} />);

    expect(screen.getByText('loading')).toBeTruthy();
    expect(screen.queryByText(PolicyAssignmentsI18nKey.NoPackages)).toBeNull();
  });
});
