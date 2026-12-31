import { escapeRegExp, isEqual } from 'lodash';
import type { editor, IRange } from 'monaco-editor';

import { ChipTranslate, FilterChipOperator } from '@/src/components/Analytics/QueryBuilder/Chips/models';
import { parseFilterRoot } from '@/src/components/Analytics/QueryBuilder/utils/deserialize';
import { fieldDisplayName } from '@/src/components/Analytics/QueryBuilder/utils/fields';
import { serializeNode } from '@/src/components/Analytics/QueryBuilder/utils/serialize';
import { RowsCellKind } from '@/src/components/Analytics/Tables/access/models';
import { QueryBuilderI18nKey, QueryChipsI18nKey } from '@/src/constants/i18n';
import { AnalyticsEntityField } from '@/src/models/analytics/entity';
import {
  QueryExpr,
  QueryExprType,
  QueryFilterNode,
  QueryGroup,
  QueryLogicalOperator,
  QueryOperator,
  QueryPredicate,
  QueryValueExpr,
  QueryValueType,
} from '@/src/models/analytics/query';
import {
  FilterGroupNode,
  FilterNode,
  FilterNodeKind,
  FilterOperandKind,
  FilterPredicateNode,
} from '@/src/models/analytics/query-builder';

// The service refuses a row limit that calls a function, so none is offered.
const NO_FUNCTIONS: [] = [];

// Only the shape is checked here; the service judges the rest.
export const parseFilterJson = (text: string): QueryFilterNode | null => {
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') return null;

    const { op, args } = parsed as { op?: unknown; args?: unknown };

    return typeof op === 'string' && Array.isArray(args) ? (parsed as QueryFilterNode) : null;
  } catch {
    return null;
  }
};

// The lines of a filter's JSON that name a field, so the one the service refused can be marked. Matched as a
// pattern, because JSON typed by hand has no fixed spacing around the colon.
export const findFieldMatches = (model: editor.ITextModel, field: string): IRange[] =>
  model
    .findMatches(`"name"\\s*:\\s*"${escapeRegExp(field)}"`, false, true, false, null, false)
    .map((match) => match.range);

// The service names the offending field in the text of a 422; only a field the filter really uses can be marked.
export const findNamedField = (message: string | undefined, filter: QueryFilterNode | null): string | null => {
  if (!message || !filter) return null;

  const json = JSON.stringify(filter);

  return (message.match(/[A-Za-z_][\w.]*/g) ?? []).find((word) => json.includes(`"name":"${word}"`)) ?? null;
};

const EQUALITY_OPERATORS: QueryOperator[] = [QueryOperator.Eq, QueryOperator.Ne];

const isGroupNode = (node: QueryFilterNode): node is QueryGroup =>
  Object.values(QueryLogicalOperator).includes(node.op as QueryLogicalOperator);

const normalizeRowFilter = (node: QueryFilterNode): QueryFilterNode => {
  if (isGroupNode(node)) {
    const args = node.args.map(normalizeRowFilter);

    return node.op !== QueryLogicalOperator.Not && args.length === 1 ? args[0] : { ...node, args };
  }

  const { op, args } = node;
  const isCallerFirst =
    EQUALITY_OPERATORS.includes(op) &&
    args.length === 2 &&
    args[0].type === QueryExprType.Param &&
    args[1].type === QueryExprType.Field;

  return isCallerFirst ? { ...node, args: [args[1], args[0]] } : node;
};

export const parseRowFilter = (filter: QueryFilterNode | null): FilterGroupNode =>
  parseFilterRoot(filter ? normalizeRowFilter(filter) : undefined, NO_FUNCTIONS);

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object';

const isWellFormed = (node: unknown): boolean => {
  if (!isRecord(node) || !Array.isArray(node.args)) return false;
  if (isGroupNode(node as unknown as QueryFilterNode)) return node.args.every(isWellFormed);

  return node.args.every(
    (arg) =>
      isRecord(arg) && (arg.type !== QueryExprType.Array || (Array.isArray(arg.items) && arg.items.every(isRecord))),
  );
};

const isChipCondition = (node: FilterNode): boolean => {
  if (node.kind !== FilterNodeKind.Predicate) return false;
  if (!Object.values<string>(FilterChipOperator).includes(node.op)) return false;
  if (node.rightKind === FilterOperandKind.Param) return EQUALITY_OPERATORS.includes(node.op);
  if (node.isNull) return EQUALITY_OPERATORS.includes(node.op);

  return typeof node.value === 'string' && node.value.trim() !== '';
};

export const isRowFilterChippable = (filter: QueryFilterNode): boolean => {
  if (!isWellFormed(filter)) return false;

  const tree = parseRowFilter(filter);
  if (!tree.children.length || !tree.children.every(isChipCondition)) return false;

  const saved = serializeNode(tree, NO_FUNCTIONS);

  return !!saved && isEqual(normalizeRowFilter(saved), normalizeRowFilter(filter));
};

export const rowsCellKind = (filter?: QueryFilterNode): RowsCellKind => {
  if (!filter) return RowsCellKind.All;
  if (!isRowFilterChippable(filter)) return RowsCellKind.Custom;

  const { op, children } = parseRowFilter(filter);
  if (children.length > 1) return RowsCellKind.Conditions;

  return op === QueryLogicalOperator.Not ? RowsCellKind.Custom : RowsCellKind.Condition;
};

export const conditionCount = (filter: QueryFilterNode): number => parseRowFilter(filter).children.length;

const OPERATOR_LABELS: Record<QueryOperator, QueryBuilderI18nKey> = {
  [QueryOperator.Eq]: QueryBuilderI18nKey.OperatorEq,
  [QueryOperator.Ne]: QueryBuilderI18nKey.OperatorNe,
  [QueryOperator.Co]: QueryBuilderI18nKey.OperatorCo,
  [QueryOperator.Nc]: QueryBuilderI18nKey.OperatorNc,
  [QueryOperator.Ico]: QueryBuilderI18nKey.OperatorCo,
  [QueryOperator.Inc]: QueryBuilderI18nKey.OperatorNc,
  [QueryOperator.Lt]: QueryBuilderI18nKey.OperatorLt,
  [QueryOperator.Gt]: QueryBuilderI18nKey.OperatorGt,
  [QueryOperator.Le]: QueryBuilderI18nKey.OperatorLe,
  [QueryOperator.Ge]: QueryBuilderI18nKey.OperatorGe,
  [QueryOperator.In]: QueryBuilderI18nKey.OperatorIn,
};

const summarizeValue = ({ value }: QueryValueExpr): string => (value === null ? 'null' : `'${value}'`);

const summarizeExpr = (expr: QueryExpr, fields: AnalyticsEntityField[]): string => {
  switch (expr.type) {
    case QueryExprType.Field:
      return fieldDisplayName(fields, expr.name);
    case QueryExprType.Param:
      return expr.name;
    case QueryExprType.Value:
      return summarizeValue(expr);
    case QueryExprType.Array:
      return expr.items.map(summarizeValue).join(', ');
    default:
      return `${expr.name}(${(expr.args ?? []).map((arg) => summarizeExpr(arg, fields)).join(', ')})`;
  }
};

const summarizeCondition = ({ op, args }: QueryPredicate, fields: AnalyticsEntityField[], t: ChipTranslate): string => {
  const [left, right] = args;
  const subject = left ? summarizeExpr(left, fields) : '';
  const isNullCheck =
    EQUALITY_OPERATORS.includes(op) && right?.type === QueryExprType.Value && right.value_type === QueryValueType.Null;
  if (isNullCheck) {
    const key = op === QueryOperator.Eq ? QueryChipsI18nKey.OperatorIsEmpty : QueryChipsI18nKey.OperatorIsNotEmpty;

    return `${subject} ${t(key).toLowerCase()}`;
  }

  return [subject, t(OPERATOR_LABELS[op] ?? op).toLowerCase(), right && summarizeExpr(right, fields)]
    .filter(Boolean)
    .join(' ');
};

export const summarizeFilter = (filter: QueryFilterNode, fields: AnalyticsEntityField[], t: ChipTranslate): string => {
  const node = normalizeRowFilter(filter);
  if (!isGroupNode(node)) return summarizeCondition(node, fields, t);

  const parts = node.args.map((child) => {
    const summary = summarizeFilter(child, fields, t);

    return isGroupNode(child) && child.args.length > 1 ? `(${summary})` : summary;
  });

  return node.op === QueryLogicalOperator.Not ? `not ${parts.join(' ')}` : parts.join(` ${node.op} `);
};

export const conditionLabel = (
  predicate: FilterPredicateNode,
  fields: AnalyticsEntityField[],
  t: ChipTranslate,
): string => {
  const filter = serializeNode(predicate, NO_FUNCTIONS);

  return filter ? summarizeFilter(filter, fields, t) : '';
};
