import { useCallback, useMemo, useState } from 'react';

import { nextColumnId } from '@/src/components/Analytics/Tables/utils';
import { EnumEntry } from '@/src/components/Analytics/Tables/models';

const toEntries = (values: string[]): EnumEntry[] =>
  (values.length > 0 ? values : ['']).map((value) => ({ id: nextColumnId(), value }));

export const useEnumEntries = (initialValues: string[]) => {
  const [entries, setEntries] = useState<EnumEntry[]>(() => toEntries(initialValues));

  const values = useMemo(() => entries.map((entry) => entry.value), [entries]);

  const findItem = useCallback((id: string) => entries.findIndex((entry) => entry.id === id), [entries]);

  const moveItem = useCallback((id: string, atIndex: number) => {
    setEntries((prev) => {
      const index = prev.findIndex((entry) => entry.id === id);
      if (index < 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(atIndex, 0, moved);
      return next;
    });
  }, []);

  const changeEntry = useCallback(
    (id: string, value: string) =>
      setEntries((prev) => prev.map((entry) => (entry.id === id ? { ...entry, value } : entry))),
    [],
  );

  const removeEntry = useCallback((id: string) => setEntries((prev) => prev.filter((entry) => entry.id !== id)), []);

  const addEntry = useCallback(() => setEntries((prev) => [...prev, ...toEntries([''])]), []);

  const reset = useCallback((nextValues: string[]) => setEntries(toEntries(nextValues)), []);

  return { entries, values, findItem, moveItem, changeEntry, removeEntry, addEntry, reset };
};
