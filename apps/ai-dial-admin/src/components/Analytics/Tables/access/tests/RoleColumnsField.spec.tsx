import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import RoleColumnsField from '@/src/components/Analytics/Tables/access/RoleColumnsField';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { AnalyticsEntityField, AnalyticsFieldType } from '@/src/models/analytics/entity';

const FIELDS: AnalyticsEntityField[] = [
  { name: 'region', source: 'events', type: AnalyticsFieldType.String, tag: 'dimension' },
  { name: 'owners.owner', source: 'owners', type: AnalyticsFieldType.String, tag: 'owners' },
];

const onChange = vi.fn();

const Host = ({ initial }: { initial: string[] }) => {
  const [selected, setSelected] = useState(initial);

  return (
    <RoleColumnsField
      tableName="events"
      fields={FIELDS}
      selected={selected}
      hasEnrichmentsFailed={false}
      onChange={(next) => {
        onChange(next);
        setSelected(next);
      }}
    />
  );
};

const openList = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('combobox', { name: AnalyticsTableAccessI18nKey.SpecificColumns }));

  return screen.findByRole('dialog', { name: AnalyticsTableAccessI18nKey.SpecificColumns });
};

beforeEach(() => vi.clearAllMocks());

describe('RoleColumnsField', () => {
  test('shows each chosen column as a tag that can be removed', async () => {
    const user = userEvent.setup();
    render(<Host initial={['region', 'dropped']} />);
    expect(screen.getByText('region')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button')[0]);

    expect(onChange).toHaveBeenLastCalledWith(['dropped']);
    expect(screen.queryByText('region')).toBeNull();
  });

  test('offers the columns of an enrichment under its name', async () => {
    const user = userEvent.setup();
    render(<Host initial={[]} />);
    const list = await openList(user);

    expect(within(list).getByRole('checkbox', { name: /owners\.owner/ })).toBeInTheDocument();
    expect(within(list).getByText(/^owners$/i)).toBeInTheDocument();
  });

  test('keeps offering a stored name the table does not know after it is unchecked', async () => {
    const user = userEvent.setup();
    render(<Host initial={['region', 'dropped']} />);
    const list = await openList(user);
    await user.click(within(list).getByRole('checkbox', { name: /dropped/ }));

    expect(onChange).toHaveBeenLastCalledWith(['region']);
    expect(within(list).getByRole('checkbox', { name: /dropped/ })).not.toBeChecked();
  });
});
