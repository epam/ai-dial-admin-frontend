import { ComparePeriod } from '@/src/components/Analytics/Usage/models';
import { BOARD_BUILDER_CONTRACT_VERSION } from '@/src/constants/analytics/board-builder';
import { timePeriodOptionsConfig } from '@/src/constants/global-time-filter';
import {
  BoardBuilderPhase,
  BoardCheckFailure,
  BoardCheckRule,
  BoardForm,
  BoardWidgetView,
  CriticReview,
  CriticVerdict,
  ProposeResult,
  UnderstandResult,
} from '@/src/models/analytics/board-builder';
import { SavedQueryTimeMode } from '@/src/models/analytics/saved-query';
import { BoardBuilderModelPhase, ParsedAnswer } from '@/src/server/board-builder/models';

const FENCE_PATTERN = /```([a-zA-Z]*)[ \t]*\n([\s\S]*?)```/g;

type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isString = (value: unknown): value is string => typeof value === 'string';

const isStringArray = (value: unknown): value is string[] => Array.isArray(value) && value.every(isString);

const isEnumValue = <T extends string>(values: Record<string, T>, value: unknown): value is T =>
  Object.values(values).includes(value as T);

const contractFailure = (detail: string, target = 'answer'): BoardCheckFailure => ({
  target,
  rule: BoardCheckRule.Contract,
  detail,
});

export const extractContractBlock = (answer: string): string | null => {
  const text = answer.replace(/\r/g, '');
  const fences = [...text.matchAll(FENCE_PATTERN)];
  const jsonFence = fences.filter(([, language]) => language.toLowerCase() === 'json').pop();
  const fence = jsonFence ?? fences.pop();
  return fence ? fence[2].trim() : null;
};

const parseBlock = (answer: string): { value?: unknown; failure?: BoardCheckFailure } => {
  const block = extractContractBlock(answer);
  if (block == null) {
    return { failure: contractFailure('The answer holds no fenced JSON block.') };
  }
  try {
    return { value: JSON.parse(block) };
  } catch {
    return { failure: contractFailure('The fenced block is not valid JSON.') };
  }
};

const checkTime = (value: unknown, failures: BoardCheckFailure[]): void => {
  const allowedPeriods = timePeriodOptionsConfig.map((option) => option.value);
  if (
    !isRecord(value) ||
    value.mode !== SavedQueryTimeMode.Relative ||
    !allowedPeriods.includes(value.period as string)
  ) {
    failures.push({
      target: 'board',
      rule: BoardCheckRule.Period,
      detail: `The period must be relative and one of ${allowedPeriods.join(', ')}.`,
    });
  }
};

const checkCompare = (value: unknown, failures: BoardCheckFailure[]): void => {
  if (!isEnumValue(ComparePeriod, value)) {
    failures.push(contractFailure(`compare must be one of ${Object.values(ComparePeriod).join(', ')}.`, 'board'));
  }
};

const requireFields = (record: JsonRecord, fields: string[], target: string, failures: BoardCheckFailure[]): void => {
  fields
    .filter((field) => record[field] == null)
    .forEach((field) => failures.push(contractFailure(`Missing field "${field}".`, target)));
};

const checkUnderstand = (record: JsonRecord, failures: BoardCheckFailure[]): void => {
  requireFields(record, ['understood_as', 'board', 'key_facts', 'time', 'compare'], 'answer', failures);
  const board = record.board;
  if (
    !isRecord(board) ||
    !isString(board.name) ||
    !isString(board.description) ||
    !isEnumValue(BoardForm, board.form)
  ) {
    failures.push(contractFailure('board needs a name, a description and a form.', 'board'));
  }
  const keyFacts = record.key_facts;
  if (
    !Array.isArray(keyFacts) ||
    !keyFacts.every((fact) => isRecord(fact) && isString(fact.label) && isString(fact.value))
  ) {
    failures.push(contractFailure('key_facts must be a list of label and value pairs.', 'board'));
  }
  checkTime(record.time, failures);
  checkCompare(record.compare, failures);
};

const checkPropose = (record: JsonRecord, failures: BoardCheckFailure[]): void => {
  requireFields(record, ['summary', 'not_split_by', 'widgets'], 'answer', failures);
  if (!isStringArray(record.not_split_by)) {
    failures.push(contractFailure('not_split_by must be a list of words.', 'board'));
  }
  if (!Array.isArray(record.widgets)) {
    failures.push(contractFailure('widgets must be a list.', 'board'));
    return;
  }
  if (record.dropped != null && !Array.isArray(record.dropped)) {
    failures.push(contractFailure('dropped must be a list.', 'board'));
  }
  record.widgets.forEach((widget, index) => {
    const target = isRecord(widget) && isString(widget.id) ? `widget:${widget.id}` : `widget:${index + 1}`;
    if (!isRecord(widget)) {
      failures.push(contractFailure('A planned widget must be an object.', target));
      return;
    }
    requireFields(
      widget,
      ['id', 'sub_question', 'view', 'data', 'lets_you_see', 'title', 'row_limit'],
      target,
      failures,
    );
    const query = widget.inline_query;
    const isSavedQuery = isString(widget.saved_query_id) && query == null;
    if (!isSavedQuery && (!isRecord(query) || !isString(query.sql) || !isString(query.name))) {
      failures.push(contractFailure('inline_query needs a name and a sql statement.', target));
    }
    if (widget.view != null && !isEnumValue(BoardWidgetView, widget.view)) {
      failures.push({ target, rule: BoardCheckRule.View, detail: `The view "${String(widget.view)}" is not allowed.` });
    }
  });
};

const PHASE_CHECKS: Record<BoardBuilderModelPhase, (record: JsonRecord, failures: BoardCheckFailure[]) => void> = {
  [BoardBuilderPhase.Understand]: checkUnderstand,
  [BoardBuilderPhase.Propose]: checkPropose,
};

export const parsePhaseAnswer = (
  phase: BoardBuilderModelPhase,
  answer: string,
): ParsedAnswer<UnderstandResult | ProposeResult> => {
  const { value, failure } = parseBlock(answer);
  if (failure) return { failures: [failure] };
  if (!isRecord(value)) return { failures: [contractFailure('The block must hold a JSON object.')] };
  if (value.contract_version !== BOARD_BUILDER_CONTRACT_VERSION) {
    return {
      failures: [
        contractFailure(
          `contract_version must be "${BOARD_BUILDER_CONTRACT_VERSION}", got ${JSON.stringify(value.contract_version)}.`,
        ),
      ],
    };
  }
  if (value.phase != null && value.phase !== phase) {
    return { failures: [contractFailure(`phase must be "${phase}", got ${JSON.stringify(value.phase)}.`)] };
  }

  const failures: BoardCheckFailure[] = [];
  PHASE_CHECKS[phase](value, failures);
  if (failures.length) return { failures };

  const result = {
    ...value,
    phase,
    changed: isStringArray(value.changed) ? value.changed : [],
    ...(phase === BoardBuilderPhase.Propose && { dropped: Array.isArray(value.dropped) ? value.dropped : [] }),
  } as unknown as UnderstandResult | ProposeResult;
  return { result, failures: [] };
};

const parseIssue = (issue: unknown): BoardCheckFailure | null => {
  if (!isRecord(issue) || !isString(issue.detail)) return null;
  return {
    target: isString(issue.target) ? issue.target : 'board',
    rule: isEnumValue(BoardCheckRule, issue.rule) ? issue.rule : BoardCheckRule.Coherence,
    detail: issue.detail,
  };
};

export const parseCriticAnswer = (answer: string): CriticReview | null => {
  const { value } = parseBlock(answer);
  if (!isRecord(value) || !isEnumValue(CriticVerdict, value.verdict)) return null;
  const issues = Array.isArray(value.issues)
    ? value.issues.map(parseIssue).filter((issue): issue is BoardCheckFailure => issue != null)
    : [];
  return { verdict: value.verdict, issues };
};
