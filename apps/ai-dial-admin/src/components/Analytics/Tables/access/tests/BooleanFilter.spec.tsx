import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DoesFilterPassParams } from 'ag-grid-community';
import { CustomFilterDisplayProps } from 'ag-grid-react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import BooleanFilter from '@/src/components/Analytics/Tables/access/BooleanFilter';
import { RoleRow } from '@/src/components/Analytics/Tables/access/models';
import { passesBooleanFilter } from '@/src/components/Analytics/Tables/access/utils';
import { BasicI18nKey, ButtonsI18nKey, QueryChipsI18nKey } from '@/src/constants/i18n';

type Props = CustomFilterDisplayProps<RoleRow, unknown, string[]>;

const onModelChange = vi.fn();

const renderFilter = (model: string[] | null = null) =>
  render(
    <BooleanFilter
      {...({ model, onModelChange, colDef: { colId: 'read', headerName: 'Read' } } as unknown as Props)}
    />,
  );

const option = (name: string) => within(screen.getByRole('group', { name: 'Read' })).getByRole('checkbox', { name });
const selectAll = () => screen.getByRole('checkbox', { name: BasicI18nKey.SelectAll });

const passes = (model: string[] | null, value: string): boolean =>
  passesBooleanFilter({
    model,
    node: { value },
    handlerParams: { getValue: (node: { value: string }) => node.value },
  } as unknown as DoesFilterPassParams<RoleRow, unknown, string[]>);

beforeEach(() => vi.clearAllMocks());

describe('BooleanFilter', () => {
  test('picks a value and clears the model with the last one', async () => {
    const { unmount } = renderFilter();
    await userEvent.click(option(QueryChipsI18nKey.ValueTrue));
    expect(onModelChange).toHaveBeenLastCalledWith(['true']);
    unmount();

    renderFilter(['true']);
    await userEvent.click(option(QueryChipsI18nKey.ValueTrue));
    expect(onModelChange).toHaveBeenLastCalledWith(null);
  });

  test('Select All picks both values', async () => {
    renderFilter(['true']);

    await userEvent.click(selectAll());

    expect(onModelChange).toHaveBeenLastCalledWith(['true', 'false']);
  });

  test('Reset clears the model', async () => {
    renderFilter(['false']);

    await userEvent.click(screen.getByRole('button', { name: ButtonsI18nKey.Reset }));

    expect(onModelChange).toHaveBeenLastCalledWith(null);
  });
});

describe('passesBooleanFilter', () => {
  test.each([
    [null, true, true],
    [['true'], true, false],
    [['false'], false, true],
    [['true', 'false'], true, true],
  ])('with %j passes held %s and not held %s', (model, isHeldShown, isMissingShown) => {
    expect(passes(model, 'true')).toBe(isHeldShown);
    expect(passes(model, 'false')).toBe(isMissingShown);
  });
});
