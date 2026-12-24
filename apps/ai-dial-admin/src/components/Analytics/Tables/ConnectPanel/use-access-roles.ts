import { useEffect, useState } from 'react';

import { getTableAccess } from '@/src/app/[lang]/tables/actions';
import { TableAccessEntry, TableGrantKey } from '@/src/models/analytics/table';

interface AccessRoles {
  readRoles: string[];
  writeRoles: string[];
  isLoading: boolean;
  isAccessReadable: boolean;
}

const getRolesWith = (key: TableGrantKey, roles: Record<string, TableAccessEntry>): string[] =>
  Object.entries(roles)
    .filter(([, entry]) => entry.privileges.includes(key))
    .map(([role]) => role);

export const useAccessRoles = (tableName: string): AccessRoles => {
  const [roles, setRoles] = useState<Record<string, TableAccessEntry>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isAccessReadable, setIsAccessReadable] = useState(true);

  // Loaded on open rather than with the page: most visits never open the panel, and a caller holding
  // no application role gets a 403 here — an expected outcome, so it degrades quietly.
  useEffect(() => {
    let isCurrent = true;
    const loadAccess = async () => {
      setIsLoading(true);
      try {
        const access = await getTableAccess(tableName);
        if (!isCurrent) return;
        setRoles(access.response?.roles ?? {});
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
  }, [tableName]);

  return {
    readRoles: getRolesWith(TableGrantKey.Read, roles),
    writeRoles: getRolesWith(TableGrantKey.Write, roles),
    isLoading,
    isAccessReadable,
  };
};
