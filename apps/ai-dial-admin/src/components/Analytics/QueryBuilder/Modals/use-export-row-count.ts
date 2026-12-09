import { useEffect, useRef, useState } from 'react';

import { getSqlEffectiveLimit } from '@/src/app/[lang]/queries/actions';
import { getQueryExportRowCount } from '@/src/components/Analytics/QueryBuilder/utils/csv-export';
import { QueryRequestKind, QueryRunRequest } from '@/src/models/analytics/query-builder';

export const useExportRowCount = (request: QueryRunRequest, shownRowCount: number) => {
  const initial = request.kind === QueryRequestKind.Sql ? shownRowCount : getQueryExportRowCount(request.query);
  const [value, setValue] = useState(String(initial));
  const isEdited = useRef(false);
  const sql = request.kind === QueryRequestKind.Sql ? request.sql : null;

  useEffect(() => {
    if (sql == null) {
      return;
    }

    let isCurrent = true;

    const loadLimit = async () => {
      try {
        const limit = await getSqlEffectiveLimit(sql);

        if (isCurrent && limit != null && !isEdited.current) {
          setValue(String(limit));
        }
      } catch {
        return;
      }
    };

    void loadLimit();

    return () => {
      isCurrent = false;
    };
  }, [sql]);

  const onChange = (next?: number | string) => {
    isEdited.current = true;
    setValue(next == null ? '' : String(next));
  };

  return { value, onChange };
};
