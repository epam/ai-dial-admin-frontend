import { describe, expect, test } from 'vitest';

import { BoardBuilderPhase, BoardCheckRule, CriticVerdict } from '@/src/models/analytics/board-builder';
import { extractContractBlock, parseCriticAnswer, parsePhaseAnswer } from '@/src/server/board-builder/parse-contract';

const UNDERSTAND = {
  contract_version: '2',
  phase: 'understand',
  understood_as: 'What drives LLM costs from month to month?',
  board: { name: 'LLM cost drivers', description: 'Costs by model and project.', form: 'drivers' },
  key_facts: [{ label: 'Period', value: 'Last 30 days' }],
  time: { mode: 'relative', period: '30d' },
  compare: 'previous-month',
  changed: [],
};

const PROPOSE = {
  contract_version: '2',
  phase: 'propose',
  summary: 'Total cost and the models behind it.',
  not_split_by: ['users'],
  widgets: [
    {
      id: 'w1',
      sub_question: 'Which models cost the most?',
      view: 'bar_chart',
      data: 'Cost per model',
      lets_you_see: 'x',
      title: 'Cost by model',
      inline_query: {
        name: 'Cost by model',
        sql: 'SELECT deployment AS model FROM dial_usage_log',
        result_view: 'chart',
      },
      row_limit: 10,
    },
  ],
};

const fenced = (value: unknown) => `\`\`\`json\n${JSON.stringify(value)}\n\`\`\``;

describe('extractContractBlock', () => {
  test('returns the last json fence when the answer has several', () => {
    expect(extractContractBlock('```json\n{"a":1}\n```\ntext\n```json\n{"b":2}\n```')).toBe('{"b":2}');
  });

  test('ignores prose and carriage-return pairs before the block', () => {
    expect(extractContractBlock('\n\r\n\rNeed a time bucket function.\n\r```json\n{"a":1}\n```')).toBe('{"a":1}');
  });

  test('falls back to a bare fence when no json fence exists', () => {
    expect(extractContractBlock('```\n{"a":1}\n```')).toBe('{"a":1}');
  });

  test('returns null when the answer has no fence', () => {
    expect(extractContractBlock('Just prose.')).toBeNull();
  });
});

describe('parsePhaseAnswer', () => {
  test('reads an Understand result and defaults changed to an empty list', () => {
    const { result, failures } = parsePhaseAnswer(BoardBuilderPhase.Understand, fenced({ ...UNDERSTAND, changed: 5 }));
    expect(failures).toEqual([]);
    expect(result).toEqual({ ...UNDERSTAND, changed: [] });
  });

  test('reads a Propose result after prose and defaults dropped to an empty list', () => {
    const { result } = parsePhaseAnswer(BoardBuilderPhase.Propose, `Prose first.\n${fenced(PROPOSE)}`);
    expect(result).toEqual({ ...PROPOSE, changed: [], dropped: [] });
  });

  test('accepts a widget kept from a saved query without inline SQL', () => {
    const { inline_query: _omitted, ...rest } = PROPOSE.widgets[0];
    const widgets = [{ ...rest, saved_query_id: 'q1' }];
    expect(parsePhaseAnswer(BoardBuilderPhase.Propose, fenced({ ...PROPOSE, widgets })).failures).toEqual([]);
  });

  test('fails an answer without a block', () => {
    const { result, failures } = parsePhaseAnswer(BoardBuilderPhase.Understand, 'No block here.');
    expect(result).toBeUndefined();
    expect(failures).toEqual([
      { target: 'answer', rule: BoardCheckRule.Contract, detail: 'The answer holds no fenced JSON block.' },
    ]);
  });

  test('fails a block that is not valid JSON', () => {
    const { failures } = parsePhaseAnswer(BoardBuilderPhase.Understand, '```json\n{oops\n```');
    expect(failures[0].detail).toBe('The fenced block is not valid JSON.');
  });

  test('fails another contract version', () => {
    const { failures } = parsePhaseAnswer(
      BoardBuilderPhase.Understand,
      fenced({ ...UNDERSTAND, contract_version: '1' }),
    );
    expect(failures[0].detail).toBe('contract_version must be "2", got "1".');
  });

  test('fails an answer for another phase', () => {
    const { failures } = parsePhaseAnswer(BoardBuilderPhase.Propose, fenced(UNDERSTAND));
    expect(failures[0].detail).toBe('phase must be "propose", got "understand".');
  });

  test('fails a missing field and a period outside the allowed set', () => {
    const { understood_as: _omitted, ...rest } = UNDERSTAND;
    const { failures } = parsePhaseAnswer(
      BoardBuilderPhase.Understand,
      fenced({ ...rest, time: { mode: 'relative', period: '90d' } }),
    );
    expect(failures.map((failure) => failure.rule)).toEqual([BoardCheckRule.Contract, BoardCheckRule.Period]);
    expect(failures[0].detail).toBe('Missing field "understood_as".');
  });

  test('fails a planned widget with a view the contract does not allow', () => {
    const widgets = [{ ...PROPOSE.widgets[0], view: 'heatmap' }];
    const { failures } = parsePhaseAnswer(BoardBuilderPhase.Propose, fenced({ ...PROPOSE, widgets }));
    expect(failures).toEqual([
      { target: 'widget:w1', rule: BoardCheckRule.View, detail: 'The view "heatmap" is not allowed.' },
    ]);
  });

  test('fails a planned widget without SQL', () => {
    const widgets = [{ ...PROPOSE.widgets[0], inline_query: { name: 'Cost by model' } }];
    const { failures } = parsePhaseAnswer(BoardBuilderPhase.Propose, fenced({ ...PROPOSE, widgets }));
    expect(failures).toEqual([
      { target: 'widget:w1', rule: BoardCheckRule.Contract, detail: 'inline_query needs a name and a sql statement.' },
    ]);
  });
});

describe('parseCriticAnswer', () => {
  test('reads a verdict with its issues and defaults an unknown rule to coherence', () => {
    const answer = fenced({
      verdict: 'fail',
      issues: [{ target: 'widget:w3', rule: 'other', detail: 'Ranks by total.' }],
    });
    expect(parseCriticAnswer(answer)).toEqual({
      verdict: CriticVerdict.Fail,
      issues: [{ target: 'widget:w3', rule: BoardCheckRule.Coherence, detail: 'Ranks by total.' }],
    });
  });

  test('returns null for an answer without a verdict', () => {
    expect(parseCriticAnswer(fenced({ issues: [] }))).toBeNull();
  });
});
