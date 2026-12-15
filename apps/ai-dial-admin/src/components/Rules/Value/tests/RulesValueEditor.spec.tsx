import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import RulesValueEditor from '@/src/components/Rules/Value/RulesValueEditor';
import RulesValueList from '@/src/components/Rules/Value/RulesValueList';
import { BasicI18nKey, FoldersI18nKey, SubjectControlI18nKey } from '@/src/constants/i18n';
import { DialRule, RuleFunction } from '@/src/models/dial/rule';

const renderEditor = (initialRules: DialRule[] = []) => {
  const onChange = vi.fn();
  const Editor = () => {
    const [rules, setRules] = useState(initialRules);
    return (
      <RulesValueEditor
        rules={rules}
        onChange={(nextRules) => {
          setRules(nextRules);
          onChange(nextRules);
        }}
      />
    );
  };
  render(<Editor />);
  return { onChange };
};

describe('RulesValueEditor', () => {
  test('adds distinct comma-separated values and removes one at a time', async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor();
    const add = screen.getByRole('button', { name: SubjectControlI18nKey.AddClaim });
    expect(add).toBeDisabled();
    await user.type(screen.getByRole('textbox', { name: FoldersI18nKey.ClaimTitle }), 'department');
    const values = screen.getByRole('textbox', { name: BasicI18nKey.Value });
    await user.type(values, 'risk, legal, risk');
    await user.click(add);

    expect(onChange).toHaveBeenLastCalledWith([
      { source: 'department', function: RuleFunction.EQUAL, targets: ['risk', 'legal'] },
    ]);
    expect(values).toHaveValue('');
    const assigned = screen.getByRole('group', { name: SubjectControlI18nKey.AssignedTo });
    await user.click(within(assigned).getAllByRole('button', { name: SubjectControlI18nKey.RemoveClaim })[0]);
    expect(onChange).toHaveBeenLastCalledWith([
      { source: 'department', function: RuleFunction.EQUAL, targets: ['legal'] },
    ]);
    await user.click(within(assigned).getByRole('button', { name: SubjectControlI18nKey.ClearAll }));
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(values).toHaveFocus();
  });

  test('keeps regex commas and different operations distinct', async () => {
    const user = userEvent.setup();
    const { onChange } = renderEditor([{ source: 'roles', function: RuleFunction.CONTAIN, targets: ['admin'] }]);
    await user.type(screen.getByRole('textbox', { name: FoldersI18nKey.ClaimTitle }), 'roles');
    await user.click(screen.getByRole('combobox', { name: new RegExp(FoldersI18nKey.OperationTitle) }));
    await user.click(await screen.findByRole('option', { name: FoldersI18nKey.REGEX }));
    await user.type(screen.getByRole('textbox', { name: BasicI18nKey.Value }), '^admin,other$');
    await user.click(screen.getByRole('button', { name: SubjectControlI18nKey.AddClaim }));
    expect(onChange).toHaveBeenLastCalledWith([
      { source: 'roles', function: RuleFunction.CONTAIN, targets: ['admin'] },
      { source: 'roles', function: RuleFunction.REGEX, targets: ['^admin,other$'] },
    ]);
  });

  test('uses the editor only for writable rules and preserves read-only inherited rules', () => {
    const rule = { source: 'title', function: RuleFunction.EQUAL, targets: ['manager'] };
    const { rerender } = render(<RulesValueList rules={[rule]} isReadonly onChange={vi.fn()} />);
    expect(screen.getByText('manager')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: SubjectControlI18nKey.ClearAll })).not.toBeInTheDocument();
    rerender(<RulesValueList rules={[rule]} isReadonly={false} onChange={vi.fn()} />);
    expect(screen.getByRole('textbox', { name: FoldersI18nKey.ClaimTitle })).toBeInTheDocument();
    expect(screen.getAllByText(/manager/).length).toBeGreaterThan(0);
  });

  test('shows accessible operation icons between the claim and value', () => {
    renderEditor([
      { source: 'department', function: RuleFunction.EQUAL, targets: ['risk'] },
      { source: 'roles', function: RuleFunction.CONTAIN, targets: ['admin'] },
      { source: 'title', function: RuleFunction.REGEX, targets: ['^lead'] },
    ]);

    const assigned = screen.getByRole('group', { name: SubjectControlI18nKey.AssignedTo });
    for (const operation of [RuleFunction.EQUAL, RuleFunction.CONTAIN, RuleFunction.REGEX]) {
      const icon = assigned.querySelector(`[data-operation="${operation}"]`);
      expect(icon).toHaveAttribute('title', FoldersI18nKey[operation]);
      const label = within(assigned).getByText(new RegExp(FoldersI18nKey[operation]));
      expect(label.parentElement).toHaveClass('[&>span.truncate]:sr-only');
    }
    expect(assigned).toHaveTextContent('department');
    expect(assigned).toHaveTextContent('risk');
  });
});
