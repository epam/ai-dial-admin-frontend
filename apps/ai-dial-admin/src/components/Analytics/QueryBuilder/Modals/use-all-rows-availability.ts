import { useEffect, useMemo, useState } from 'react';

import { isSqlStatementValid } from '@/src/app/[lang]/queries/actions';
import { removeTrailingLimitOffset } from '@/src/components/Analytics/QueryBuilder/utils/sql-top-level';
import { QueryRequestKind, QueryRunRequest, SqlRowLimitRemovalKind } from '@/src/models/analytics/query-builder';

export const useAllRowsAvailability = (request: QueryRunRequest): boolean => {
  const sql = request.kind === QueryRequestKind.Sql ? request.sql : null;
  const removal = useMemo(() => (sql == null ? null : removeTrailingLimitOffset(sql)), [sql]);
  const removedSql = removal?.kind === SqlRowLimitRemovalKind.Removed ? removal.sql : null;
  const [validSql, setValidSql] = useState<string | null>(null);

  useEffect(() => {
    if (removedSql == null) {
      return;
    }

    let isCurrent = true;

    const validate = async () => {
      try {
        const isValid = await isSqlStatementValid(removedSql);

        if (isCurrent && isValid) {
          setValidSql(removedSql);
        }
      } catch {
        return;
      }
    };

    void validate();

    return () => {
      isCurrent = false;
    };
  }, [removedSql]);

  if (removal == null || removal.kind === SqlRowLimitRemovalKind.Unchanged) {
    return true;
  }

  return removedSql != null && removedSql === validSql;
};
