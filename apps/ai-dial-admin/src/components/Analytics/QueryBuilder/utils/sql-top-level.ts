import {
  SqlLimitRefusal,
  SqlRowLimitRemoval,
  SqlRowLimitRemovalKind,
  SqlToken,
  SqlTokenKind,
} from '@/src/models/analytics/query-builder';

const WORD_CHAR = /[A-Za-z0-9_$]/;
const WHITESPACE = /\s/;
const WHOLE_NUMBER = /^\d+$/;
const QUOTES = new Set(["'", '"', '`']);

const findClosingQuote = (sql: string, start: number): number => {
  const quote = sql[start];

  for (let i = start + 1; i < sql.length; i++) {
    if (sql[i] !== quote) {
      continue;
    }

    if (sql[i + 1] === quote) {
      i++;
    } else {
      return i + 1;
    }
  }

  return -1;
};

const findLineCommentEnd = (sql: string, start: number): number => {
  const end = sql.indexOf('\n', start);

  return end === -1 ? sql.length : end + 1;
};

const findBlockCommentEnd = (sql: string, start: number): number => {
  const end = sql.indexOf('*/', start + 2);

  return end === -1 ? -1 : end + 2;
};

const readWordEnd = (sql: string, start: number): number => {
  let end = start;

  while (end < sql.length && WORD_CHAR.test(sql[end])) {
    end++;
  }

  return end;
};

export const scanTopLevelTokens = (sql: string): SqlToken[] | null => {
  const tokens: SqlToken[] = [];
  let depth = 0;
  let groupStart = 0;
  let i = 0;

  while (i < sql.length) {
    const char = sql[i];
    const next = sql[i + 1];

    if (char === '-' && next === '-') {
      i = findLineCommentEnd(sql, i);
    } else if (char === '/' && next === '*') {
      const end = findBlockCommentEnd(sql, i);

      if (end === -1) {
        return null;
      }

      i = end;
    } else if (QUOTES.has(char)) {
      const end = findClosingQuote(sql, i);

      if (end === -1) {
        return null;
      }

      if (depth === 0) {
        tokens.push({ kind: SqlTokenKind.Quoted, text: sql.slice(i, end), start: i });
      }

      i = end;
    } else if (char === '(') {
      if (depth === 0) {
        groupStart = i;
      }

      depth++;
      i++;
    } else if (char === ')') {
      depth--;

      if (depth < 0) {
        return null;
      }

      if (depth === 0) {
        tokens.push({ kind: SqlTokenKind.Group, text: sql.slice(groupStart, i + 1), start: groupStart });
      }

      i++;
    } else if (depth > 0 || WHITESPACE.test(char)) {
      i++;
    } else if (WORD_CHAR.test(char)) {
      const end = readWordEnd(sql, i);

      tokens.push({ kind: SqlTokenKind.Word, text: sql.slice(i, end), start: i });
      i = end;
    } else {
      tokens.push({ kind: SqlTokenKind.Symbol, text: char, start: i });
      i++;
    }
  }

  return depth === 0 ? tokens : null;
};

const isWord = (token: SqlToken | undefined, word: string): boolean =>
  token?.kind === SqlTokenKind.Word && token.text.toUpperCase() === word;

const isPlainNumber = (token: SqlToken | undefined): boolean =>
  token?.kind === SqlTokenKind.Word && WHOLE_NUMBER.test(token.text);

const isSemicolon = (token: SqlToken): boolean => token.kind === SqlTokenKind.Symbol && token.text === ';';

const isRowLimitKeyword = (token: SqlToken): boolean => isWord(token, 'LIMIT') || isWord(token, 'OFFSET');

const isUnionOrWith = (token: SqlToken): boolean => isWord(token, 'UNION') || isWord(token, 'WITH');

const isClausePairs = (tokens: SqlToken[], words: string[]): boolean =>
  tokens.length === words.length * 2 &&
  words.every((word, index) => isWord(tokens[index * 2], word) && isPlainNumber(tokens[index * 2 + 1]));

const isTrailingClauses = (tokens: SqlToken[]): boolean =>
  isClausePairs(tokens, ['LIMIT']) || isClausePairs(tokens, ['OFFSET']) || isClausePairs(tokens, ['LIMIT', 'OFFSET']);

const refuse = (reason: SqlLimitRefusal): SqlRowLimitRemoval => ({ kind: SqlRowLimitRemovalKind.Refused, reason });

export const removeTrailingLimitOffset = (sql: string): SqlRowLimitRemoval => {
  const scanned = scanTopLevelTokens(sql);

  if (scanned == null) {
    return refuse(SqlLimitRefusal.Unreadable);
  }

  let end = scanned.length;

  while (end > 0 && isSemicolon(scanned[end - 1])) {
    end--;
  }

  const tokens = scanned.slice(0, end);
  const firstClause = tokens.findIndex(isRowLimitKeyword);

  if (firstClause === -1) {
    return { kind: SqlRowLimitRemovalKind.Unchanged };
  }

  if (tokens.some(isUnionOrWith)) {
    return refuse(SqlLimitRefusal.UnionOrWith);
  }

  if (!isTrailingClauses(tokens.slice(firstClause))) {
    return refuse(SqlLimitRefusal.NotTrailing);
  }

  return {
    kind: SqlRowLimitRemovalKind.Removed,
    sql: sql.slice(0, tokens[firstClause].start).trimEnd(),
  };
};
