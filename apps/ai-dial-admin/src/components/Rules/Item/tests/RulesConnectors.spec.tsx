import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';

import RulesItem from '@/src/components/Rules/Item/RulesItem';
import RulesItemBody from '@/src/components/Rules/Item/RulesItemBody';
import RulesList from '@/src/components/Rules/RulesList';
import * as RuleFolderContext from '@/src/context/RuleFolderContext';
import { RuleFunction } from '@/src/models/dial/rule';

interface TestResizeObserver extends ResizeObserver {
  trigger: (entries: ResizeObserverEntry[]) => void;
}

describe('rule connectors', () => {
  afterEach(() => vi.restoreAllMocks());

  test('keeps the folder connector at the heading as the folder expands and collapses', async () => {
    const user = userEvent.setup();
    const observe = vi.spyOn(ResizeObserver.prototype, 'observe');
    const setLastRuleOffset = vi.fn();
    render(<RulesItem rules={[]} folderName="Acme" indentIndex={1} setLastRuleOffset={setLastRuleOffset} />);

    const connector = screen.getByTestId('folder-rule-connector');
    const root = connector.parentElement!.parentElement!;
    const header = root.lastElementChild!.firstElementChild as HTMLElement;
    const rootHeight = vi.spyOn(root, 'offsetHeight', 'get').mockReturnValue(200);
    vi.spyOn(header, 'offsetHeight', 'get').mockReturnValue(24);
    const observerIndex = observe.mock.calls.findIndex(([element]) => element === root);
    const observer = observe.mock.contexts[observerIndex] as TestResizeObserver;

    act(() => observer.trigger([]));
    expect(connector.parentElement).toHaveStyle({ height: '24px' });
    expect(setLastRuleOffset).toHaveBeenLastCalledWith(188);

    await user.click(screen.getByRole('button', { name: 'Acme' }));
    rootHeight.mockReturnValue(24);
    act(() => observer.trigger([]));
    expect(connector.parentElement).toHaveStyle({ height: '24px' });
    expect(setLastRuleOffset).toHaveBeenLastCalledWith(12);

    await user.click(screen.getByRole('button', { name: 'Acme' }));
    rootHeight.mockReturnValue(240);
    act(() => observer.trigger([]));
    expect(connector.parentElement).toHaveStyle({ height: '24px' });
    expect(setLastRuleOffset).toHaveBeenLastCalledWith(228);
  });

  test('ends the folder ladder at the final heading when nested content changes height', () => {
    vi.spyOn(RuleFolderContext, 'useRuleFolder').mockReturnValue({
      filePath: 'public/Acme/',
    } as RuleFolderContext.RuleFolderContextType);
    const observe = vi.spyOn(ResizeObserver.prototype, 'observe');
    render(<RulesList rulesMap={{ 'public/': [], 'public/Acme/': [] }} onChange={vi.fn()} />);

    const connector = screen.getAllByTestId('folder-rule-connector').at(-1)!;
    const root = connector.parentElement!.parentElement!;
    const header = root.lastElementChild!.firstElementChild as HTMLElement;
    const rootHeight = vi.spyOn(root, 'offsetHeight', 'get').mockReturnValue(200);
    vi.spyOn(header, 'offsetHeight', 'get').mockReturnValue(24);
    const observerIndex = observe.mock.calls.findIndex(([element]) => element === root);
    const observer = observe.mock.contexts[observerIndex] as TestResizeObserver;

    act(() => observer.trigger([]));
    expect(screen.getByTestId('folder-rules-connector')).toHaveStyle({ bottom: '188px' });
    rootHeight.mockReturnValue(24);
    act(() => observer.trigger([]));
    expect(screen.getByTestId('folder-rules-connector')).toHaveStyle({ bottom: '12px' });
  });

  test('ends the editable vertical line at the input row as assigned values resize', () => {
    const observe = vi.spyOn(ResizeObserver.prototype, 'observe');
    render(<RulesItemBody rules={[]} folderName="Acme" isLast onChange={vi.fn()} />);

    const connector = screen.getByTestId('rule-editor-connector');
    const inputRow = connector.parentElement!.parentElement!;
    const editor = inputRow.parentElement!;
    const editorHeight = vi.spyOn(editor, 'offsetHeight', 'get').mockReturnValue(120);
    vi.spyOn(inputRow, 'offsetHeight', 'get').mockReturnValue(40);
    const observerIndex = observe.mock.calls.findIndex(([element]) => element === editor);
    const observer = observe.mock.contexts[observerIndex] as TestResizeObserver;

    expect(connector.parentElement).toHaveClass('items-center', 'self-stretch');
    act(() => observer.trigger([]));
    expect(screen.getByTestId('rule-values-connector').style.height).toBe('calc(100% - 100px)');

    editorHeight.mockReturnValue(200);
    act(() => observer.trigger([]));
    expect(screen.getByTestId('rule-values-connector').style.height).toBe('calc(100% - 180px)');
  });

  test('continues to end the inherited rule line at the last read-only rule', () => {
    const observe = vi.spyOn(ResizeObserver.prototype, 'observe');
    render(
      <RulesItemBody
        rules={[{ source: 'department', function: RuleFunction.EQUAL, targets: ['risk'] }]}
        folderName="Acme"
      />,
    );

    const rule = screen.getByText('risk').closest('.dial-kit-input') as HTMLElement;
    vi.spyOn(rule, 'offsetHeight', 'get').mockReturnValue(40);
    const observerIndex = observe.mock.calls.findIndex(([element]) => element === rule);
    const observer = observe.mock.contexts[observerIndex] as TestResizeObserver;

    act(() => observer.trigger([]));
    expect(screen.getByTestId('rule-values-connector').style.height).toBe('calc(100% - 20px)');
    expect(screen.queryByTestId('rule-editor-connector')).not.toBeInTheDocument();
  });
});
