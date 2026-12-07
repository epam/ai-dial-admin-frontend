import {
  BOARD_HASH_COLUMNS,
  BOARD_JUDGEMENT_WORDS,
  BOARD_MONTH_NAMES,
  BOARD_VIEW_CHART_TYPES,
} from '@/src/constants/analytics/board-builder';
import {
  BoardBuilderPhase,
  BoardCheckFailure,
  BoardCheckRule,
  BoardWidgetView,
  PlannedWidget,
  ProposeResult,
  UnderstandResult,
} from '@/src/models/analytics/board-builder';
import { SelectItem } from '@/src/server/board-builder/models';

const YEAR_PATTERN = /\b(19|20)\d{2}\b/;
const ALIAS_PATTERN = /^([\s\S]*?)\s+as\s+("[^"]+"|`[^`]+`|[A-Za-z_][\w]*)$/i;
const IDENTIFIER_PATTERN = /^("[^"]+"|`[^`]+`|[A-Za-z_][\w.]*)$/;

const words = (text: string): string[] => text.toLowerCase().match(/[a-z]+/g) ?? [];

export const findJudgementWord = (text: string): string | undefined =>
  words(text).find((word) => BOARD_JUDGEMENT_WORDS.includes(word));

export const findDate = (text: string): string | undefined =>
  words(text).find((word) => BOARD_MONTH_NAMES.includes(word)) ?? text.match(YEAR_PATTERN)?.[0];

const unquote = (identifier: string): string => identifier.replace(/^["`]|["`]$/g, '').toLowerCase();

const findTopLevelKeyword = (sql: string, keyword: string, from: number): number => {
  let depth = 0;
  let quote: string | null = null;
  for (let index = from; index < sql.length; index++) {
    const char = sql[index];
    if (quote) {
      if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') quote = char;
    else if (char === '(') depth++;
    else if (char === ')') depth--;
    else if (
      depth === 0 &&
      sql.slice(index, index + keyword.length).toLowerCase() === keyword &&
      !/\w/.test(sql[index - 1] ?? ' ') &&
      !/\w/.test(sql[index + keyword.length] ?? ' ')
    ) {
      return index;
    }
  }
  return -1;
};

const splitTopLevel = (text: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === "'" || char === '"' || char === '`') quote = char;
    else if (char === '(') depth++;
    else if (char === ')') depth--;
    else if (char === ',' && depth === 0) {
      parts.push(text.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((part) => part.trim()).filter(Boolean);
};

export const parseSelectList = (sql: string): SelectItem[] => {
  const select = findTopLevelKeyword(sql, 'select', 0);
  if (select < 0) return [];
  const listStart = select + 'select'.length;
  const from = findTopLevelKeyword(sql, 'from', listStart);
  const list = sql.slice(listStart, from < 0 ? sql.length : from).replace(/^\s*distinct\s+/i, '');
  return splitTopLevel(list).map((item) => {
    const match = item.match(ALIAS_PATTERN);
    return match ? { expression: match[1].trim(), alias: unquote(match[2]) } : { expression: item, alias: null };
  });
};

const checkText = (target: string, texts: (string | undefined)[], failures: BoardCheckFailure[]): void => {
  texts
    .filter((text): text is string => Boolean(text))
    .forEach((text) => {
      const judgement = findJudgementWord(text);
      if (judgement) {
        failures.push({
          target,
          rule: BoardCheckRule.Neutral,
          detail: `"${text}" uses the judgement word "${judgement}".`,
        });
      }
      const date = findDate(text);
      if (date) {
        failures.push({ target, rule: BoardCheckRule.Recurs, detail: `"${text}" names the date "${date}".` });
      }
    });
};

const checkColumns = (target: string, widget: PlannedWidget, failures: BoardCheckFailure[]): void => {
  const sql = widget.inline_query?.sql ?? '';
  parseSelectList(sql).forEach(({ expression, alias }) => {
    if (!alias) {
      failures.push({
        target,
        rule: BoardCheckRule.Words,
        detail: `The column "${expression}" has no alias; every shown column needs a plain-word alias.`,
      });
    }
    if (
      IDENTIFIER_PATTERN.test(expression) &&
      BOARD_HASH_COLUMNS.includes(unquote(expression).split('.').pop() ?? '')
    ) {
      failures.push({
        target,
        rule: BoardCheckRule.Words,
        detail: `The widget splits by "${expression}", which holds hashes nobody recognises.`,
      });
    }
  });
};

const checkView = (target: string, widget: PlannedWidget, failures: BoardCheckFailure[]): void => {
  const { view } = widget;
  if (!widget.inline_query || !Object.values(BoardWidgetView).includes(view)) return;
  const expectedChart = BOARD_VIEW_CHART_TYPES[view];
  const chart = widget.inline_query?.chart?.type;
  if (expectedChart && chart !== expectedChart) {
    failures.push({
      target,
      rule: BoardCheckRule.View,
      detail: `A ${view} widget needs a ${expectedChart} chart, got ${chart ?? 'none'}.`,
    });
  }
};

const checkPropose = (result: ProposeResult): BoardCheckFailure[] => {
  const failures: BoardCheckFailure[] = [];
  checkText('board', [result.summary], failures);
  const seen = new Set<string>();
  result.widgets.forEach((widget) => {
    const target = `widget:${widget.id}`;
    if (seen.has(widget.id)) {
      failures.push({ target, rule: BoardCheckRule.Layout, detail: `The id "${widget.id}" is used twice.` });
    }
    seen.add(widget.id);
    checkText(target, [widget.sub_question, widget.title, widget.description], failures);
    checkView(target, widget, failures);
    checkColumns(target, widget, failures);
  });
  return failures;
};

export const checkPlan = (result: UnderstandResult | ProposeResult): BoardCheckFailure[] =>
  result.phase === BoardBuilderPhase.Propose ? checkPropose(result) : [];
