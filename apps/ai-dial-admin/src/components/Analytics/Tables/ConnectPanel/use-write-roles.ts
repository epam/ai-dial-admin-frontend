import { useEffect, useState } from 'react';

import { getTableAccess } from '@/src/app/[lang]/tables/actions';
import { TableGrantKey } from '@/src/models/analytics/table';

interface WriteRoles {
  roles: string[];
  isLoading: boolean;
  isAccessReadable: boolean;
}

export const useWriteRoles = (tableName: string, isReadOnly: boolean): WriteRoles => {
  const [roles, setRoles] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(!isReadOnly);
  const [isAccessReadable, setIsAccessReadable] = useState(true);

  // Loaded on open rather than with the page: most visits never open the panel, and a caller holding
  // no application role gets a 403 here — an expected outcome, so it degrades quietly.
  useEffect(() => {
    if (isReadOnly) return;
    let isCurrent = true;
    const loadAccess = async () => {
      setIsLoading(true);
      try {
        const access = await getTableAccess(tableName);
        if (!isCurrent) return;
        setRoles(
          Object.entries(access.response?.roles ?? {})
            .filter(([, entry]) => entry.privileges.includes(TableGrantKey.Write))
            .map(([role]) => role),
        );
        setIsAccessReadable(Boolean(access.response));
      } catch {
        if (isCurrent) setIsAccessReadable(false);
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };
    void loadAccess();
    return () => {
      isCurrent = false;
    };
  }, [tableName, isReadOnly]);

  return { roles, isLoading, isAccessReadable };
};
