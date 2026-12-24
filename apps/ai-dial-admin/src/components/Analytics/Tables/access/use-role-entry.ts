'use client';

import { isEqual } from 'lodash';
import { useMemo, useState } from 'react';

import { EVERYONE_ROLE } from '@/src/components/Analytics/Tables/access/constants';
import {
  AccessChangeOutcome,
  EntryDraft,
  EntryLocks,
  RowsAccess,
} from '@/src/components/Analytics/Tables/access/models';
import { findNamedField } from '@/src/components/Analytics/Tables/access/row-limit';
import { TableAccessState } from '@/src/components/Analytics/Tables/access/use-table-access';
import {
  buildEntry,
  draftFromEntry,
  isDraftChanged,
  isDraftComplete,
  isOpenToEveryone,
  withLocks,
} from '@/src/components/Analytics/Tables/access/utils';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { IneffectiveGrant, TableAccessEntry } from '@/src/models/analytics/table';
import { getSuccessNotification } from '@/src/utils/notification';

interface Params {
  access: TableAccessState;
  storedRole: string | null;
  isSystem: boolean;
  isEnrichment: boolean;
  onStored: (role: string) => void;
  onClose: () => void;
}

export const useRoleEntry = ({ access, storedRole, isSystem, isEnrichment, onStored, onClose }: Params) => {
  const t = useI18n();
  const { showNotification } = useNotification();

  const [role, setRole] = useState(storedRole ?? '');
  const locks: EntryLocks = { isSystem, isEnrichment, isEveryone: role === EVERYONE_ROLE };
  const [stored, setStored] = useState<TableAccessEntry | undefined>(access.roles[role]);
  const [initial, setInitial] = useState<EntryDraft>(() => draftFromEntry(stored, locks));
  const [draft, setDraft] = useState<EntryDraft>(initial);
  const [grants, setGrants] = useState<IneffectiveGrant[]>([]);
  const [isConflict, setIsConflict] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [refusal, setRefusal] = useState<string | undefined>();
  const [resetCount, setResetCount] = useState(0);

  const isChanged = storedRole === null || isDraftChanged(stored, initial, draft, isEnrichment);
  const canSave = !!role && !isSaving && !isConflict && isDraftComplete(draft) && isChanged;
  const isWideOpen = locks.isEveryone && draft.canRead && draft.rowsAccess === RowsAccess.All;
  const highlightedField = useMemo(() => findNamedField(refusal, draft.filter), [refusal, draft.filter]);

  const onChange = (patch: Partial<EntryDraft>) => setDraft((prev) => ({ ...prev, ...patch }));

  const onChangeRole = (next: string) => {
    setRole(next);
    setDraft((prev) => withLocks(prev, { ...locks, isEveryone: next === EVERYONE_ROLE }));
  };

  const resetTo = (entry: TableAccessEntry | undefined) => {
    const next = draftFromEntry(entry, locks);
    setStored(entry);
    setInitial(next);
    setDraft(next);
  };

  const send = async () => {
    setIsSaving(true);
    setRefusal(undefined);
    const res = await access.saveEntry(role, buildEntry(stored, draft, isEnrichment));
    setIsSaving(false);

    if (res.outcome === AccessChangeOutcome.Conflict) {
      setIsConflict(true);
      return;
    }
    if (res.outcome === AccessChangeOutcome.Failed) {
      setRefusal(res.errorMessage);
      return;
    }

    showNotification(getSuccessNotification(t(AnalyticsTablesI18nKey.AccessSaved)));
    const ineffective = res.result?.ineffective_grants ?? [];
    if (!ineffective.length) {
      onClose();
      return;
    }
    setGrants(ineffective);
    resetTo(res.stored);
    onStored(role);
  };

  const onSave = () => {
    if (!isEqual(access.roles[role], stored)) {
      setIsConflict(true);
      return;
    }
    if (isWideOpen && !isOpenToEveryone(stored)) {
      setIsConfirmOpen(true);
      return;
    }

    void send();
  };

  const onConfirm = () => {
    setIsConfirmOpen(false);
    void send();
  };

  const onLimitRows = () => {
    setIsConfirmOpen(false);
    onChange({ rowsAccess: RowsAccess.Specific });
  };

  const onReload = async () => {
    setIsSaving(true);
    const config = await access.reload();
    setIsSaving(false);
    if (!config) return;

    const fresh: TableAccessEntry | undefined = config.roles[role];
    resetTo(fresh);
    if (fresh) onStored(role);
    setGrants([]);
    setRefusal(undefined);
    setIsConflict(false);
    setResetCount((count) => count + 1);
  };

  return {
    role,
    locks,
    draft,
    grants,
    isConflict,
    isSaving,
    isConfirmOpen,
    isWideOpen,
    canSave,
    highlightedField,
    resetCount,
    onChange,
    onChangeRole,
    onSave,
    onConfirm,
    onLimitRows,
    onCloseConfirm: () => setIsConfirmOpen(false),
    onReload,
  };
};
