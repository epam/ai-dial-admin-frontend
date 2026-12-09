'use client';

import { FC, useCallback, useMemo, useRef, useState } from 'react';

import { LinkTargetOptions, ResourceDependency } from '@/src/models/dial/resource-dependency';
import DelegatedLinkModal from './DelegatedLinkModal';
import DelegatedLinksGrid from './DelegatedLinksGrid';
import { getCopyLinkId } from './utils/copy-link-id';
import { NEW_LINK, toLink, toLinkFormValues } from './utils/link-form';
import { getLinks, mergeLinks } from './utils/split-dependencies';
import { insertDependencyAfter, removeDependency, replaceDependency } from './utils/update-dependencies';
import { isDeclarationFull } from './utils/validate-link';
import { LinkFormValues } from './models';

interface Props {
  /** The whole declaration, requests included: link IDs are unique across it and the limit counts all of it. */
  dependencies?: ResourceDependency[];
  targetOptions?: LinkTargetOptions;
  isReadOnly?: boolean;
  getHint?: (link: ResourceDependency) => string | undefined;
  onChange: (dependencies?: ResourceDependency[]) => void;
}

interface ModalState {
  /** Index within the links of the one being edited; absent when adding. */
  index?: number;
}

// Match by link ID (unique across the declaration): a row's data object may predate the last change.
const indexOfLink = (links: ResourceDependency[], link?: ResourceDependency) =>
  link ? links.findIndex((current) => current.link_id === link.link_id) : -1;

const DelegatedLinks: FC<Props> = ({ dependencies, targetOptions, isReadOnly, getHint, onChange }) => {
  const [modal, setModal] = useState<ModalState | null>(null);

  const links = useMemo(() => getLinks(dependencies), [dependencies]);
  const isLimitReached = isDeclarationFull(dependencies);

  // Grid cell renderers keep the callbacks they were created with, so the row handlers must stay
  // referentially stable and read the latest state through a ref instead of a stale closure.
  const latest = useRef({ links, dependencies, isLimitReached, onChange });
  latest.current = { links, dependencies, isLimitReached, onChange };

  const onChangeLinks = useCallback((next: ResourceDependency[] = []) => {
    const { dependencies: current, onChange: emit } = latest.current;
    emit(mergeLinks(current, next));
  }, []);

  const onOpenAdd = useCallback(() => setModal({}), []);
  const onCloseModal = useCallback(() => setModal(null), []);

  const onOpenEdit = useCallback((link?: ResourceDependency) => {
    const index = indexOfLink(latest.current.links, link);
    if (index >= 0) {
      setModal({ index });
    }
  }, []);

  const onDuplicate = useCallback(
    (link?: ResourceDependency) => {
      const { links: current, dependencies: all, isLimitReached: isFull } = latest.current;
      const index = indexOfLink(latest.current.links, link);
      if (!link || index < 0 || isFull) {
        return;
      }
      const linkId = getCopyLinkId(
        link.link_id,
        (all ?? []).map((item) => item.link_id),
      );
      onChangeLinks(insertDependencyAfter(current, index, { ...current[index], link_id: linkId }));
    },
    [onChangeLinks],
  );

  const onRemove = useCallback(
    (link?: ResourceDependency) => {
      const index = indexOfLink(latest.current.links, link);
      if (index >= 0) {
        onChangeLinks(removeDependency(latest.current.links, index));
      }
    },
    [onChangeLinks],
  );

  const onConfirmModal = useCallback(
    (values: LinkFormValues) => {
      const link = toLink(values);
      onChangeLinks(modal?.index == null ? [...links, link] : replaceDependency(links, modal.index, link));
      setModal(null);
    },
    [links, modal, onChangeLinks],
  );

  const editedIndex = modal?.index;
  const editedLink = editedIndex == null ? undefined : links[editedIndex];

  return (
    <>
      <DelegatedLinksGrid
        links={links}
        isLimitReached={isLimitReached}
        isReadOnly={isReadOnly}
        getHint={getHint}
        onAdd={onOpenAdd}
        onEdit={onOpenEdit}
        onDuplicate={onDuplicate}
        onRemove={onRemove}
      />
      {modal && (
        <DelegatedLinkModal
          isEdit={editedLink != null}
          initialValues={editedLink ? toLinkFormValues(editedLink) : NEW_LINK}
          otherLinkIds={(dependencies ?? [])
            .filter((current) => current !== editedLink)
            .map((current) => current.link_id)}
          targetOptions={targetOptions}
          onClose={onCloseModal}
          onConfirm={onConfirmModal}
        />
      )}
    </>
  );
};

export default DelegatedLinks;
