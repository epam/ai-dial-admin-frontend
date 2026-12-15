'use client';

import { FC, useCallback, useMemo, useRef, useState } from 'react';

import { NoDataContent } from '@epam/ai-dial-ui-kit';

import { ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { ResourceAccess, ResourceDependency } from '@/src/models/dial/resource-dependency';
import AdminConsent from './AdminConsent/AdminConsent';
import DependenciesGrid from './DependenciesGrid';
import DependencyModal from './DependencyModal';
import { DependencyFormValues } from './models';
import { getCopyLinkId } from './utils/copy-link-id';
import {
  addDependency,
  insertDependencyAfter,
  isDeclarationDirty,
  removeDependency,
  replaceDependency,
  toDependency,
  toFormValues,
} from './utils/update-dependencies';
import { getRequests, mergeRequests } from './utils/split-dependencies';
import { isStarPath } from './utils/validate-dependency';
import { isDeclarationFull } from './utils/validate-link';
import { useAdminConsent } from './use-admin-consent';

interface Props {
  /** The whole draft declaration, links included: link IDs are unique across it and the limit counts all of it. */
  dependencies?: ResourceDependency[];
  savedDependencies?: ResourceDependency[];
  /** The path Core keys the admin consent of the holder by. */
  appPath: string;
  /** The declaration cannot change here, so it can never differ from the saved one. */
  isReadOnly?: boolean;
  onChange: (dependencies?: ResourceDependency[]) => void;
}

interface ModalState {
  /** Index of the dependency being edited; absent when adding. */
  index?: number;
}

const NEW_DEPENDENCY: DependencyFormValues = { linkId: '', path: '', access: [ResourceAccess.Read], isRequired: false };

const indexOfRequest = (requests: ResourceDependency[], request?: ResourceDependency) =>
  request ? requests.findIndex((current) => current.link_id === request.link_id) : -1;

const Requests: FC<Props> = ({ dependencies: allDependencies, savedDependencies, appPath, isReadOnly, onChange }) => {
  const t = useI18n();
  const [modal, setModal] = useState<ModalState | null>(null);

  // Consent covers requests only (Core ignores delegated links), so everything below sees requests alone.
  const savedRequests = useMemo(() => getRequests(savedDependencies), [savedDependencies]);
  const { status, isLoading, hasFailed, isMutating, approve, revoke } = useAdminConsent(appPath, savedRequests);

  const dependencies = useMemo(() => getRequests(allDependencies), [allDependencies]);
  const isDirty = useMemo(
    () => !isReadOnly && isDeclarationDirty(savedRequests, dependencies),
    [isReadOnly, savedRequests, dependencies],
  );
  const isLimitReached = isDeclarationFull(allDependencies);

  const latest = useRef({ dependencies, allDependencies, isLimitReached, onChange });
  latest.current = { dependencies, allDependencies, isLimitReached, onChange };

  const onChangeDependencies = useCallback((next: ResourceDependency[] = []) => {
    const { allDependencies: current, onChange: emit } = latest.current;
    emit(mergeRequests(current, next));
  }, []);

  const onOpenAdd = useCallback(() => setModal({}), []);
  const onCloseModal = useCallback(() => setModal(null), []);

  const onOpenEdit = useCallback((dependency?: ResourceDependency) => {
    const index = indexOfRequest(latest.current.dependencies, dependency);
    if (index >= 0) {
      setModal({ index });
    }
  }, []);

  const onDuplicate = useCallback(
    (dependency?: ResourceDependency) => {
      const { dependencies: current, allDependencies: all, isLimitReached: isFull } = latest.current;
      const index = indexOfRequest(current, dependency);
      if (!dependency || index < 0 || isFull || isStarPath(current[index].target?.url ?? '')) {
        return;
      }
      const linkId = getCopyLinkId(
        dependency.link_id,
        (all ?? []).map((item) => item.link_id),
      );
      onChangeDependencies(insertDependencyAfter(current, index, { ...current[index], link_id: linkId }));
    },
    [onChangeDependencies],
  );

  const onRemove = useCallback(
    (dependency?: ResourceDependency) => {
      const index = indexOfRequest(latest.current.dependencies, dependency);
      if (index >= 0) {
        onChangeDependencies(removeDependency(latest.current.dependencies, index));
      }
    },
    [onChangeDependencies],
  );

  const onConfirmModal = useCallback(
    (values: DependencyFormValues) => {
      const dependency = toDependency(values);
      onChangeDependencies(
        modal?.index == null
          ? addDependency(dependencies, dependency)
          : replaceDependency(dependencies, modal.index, dependency),
      );
      setModal(null);
    },
    [dependencies, modal, onChangeDependencies],
  );

  if (hasFailed) {
    return <NoDataContent title={t(ResourceDependenciesI18nKey.ConsentUnavailable)} />;
  }

  const editedIndex = modal?.index;
  const editedRequest = editedIndex == null ? undefined : dependencies[editedIndex];
  // Link IDs are unique across the whole declaration, so the delegated links count as well.
  const otherLinkIds = (allDependencies ?? [])
    .filter((current) => current !== editedRequest)
    .map((current) => current.link_id);

  const hasOtherStar = dependencies.some(
    (current) => current !== editedRequest && isStarPath(current.target?.url ?? ''),
  );

  return (
    <div className="flex flex-col h-full min-h-0">
      <AdminConsent
        savedDependencies={savedRequests}
        isDirty={isDirty}
        status={status}
        isLoading={isLoading}
        isMutating={isMutating}
        onApprove={approve}
        onRevoke={revoke}
      />
      <DependenciesGrid
        dependencies={dependencies}
        isLimitReached={isLimitReached}
        isReadOnly={isReadOnly}
        onAdd={onOpenAdd}
        onEdit={onOpenEdit}
        onDuplicate={onDuplicate}
        onRemove={onRemove}
      />
      {modal && (
        <DependencyModal
          isEdit={editedIndex != null}
          initialValues={editedIndex != null ? toFormValues(dependencies[editedIndex]) : NEW_DEPENDENCY}
          otherLinkIds={otherLinkIds}
          hasOtherStar={hasOtherStar}
          onClose={onCloseModal}
          onConfirm={onConfirmModal}
        />
      )}
    </div>
  );
};

export default Requests;
