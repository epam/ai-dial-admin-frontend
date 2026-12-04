'use client';

import { FC, useCallback, useMemo, useState } from 'react';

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

const DelegatedLinks: FC<Props> = ({ dependencies, targetOptions, isReadOnly, getHint, onChange }) => {
  const [modal, setModal] = useState<ModalState | null>(null);

  const links = useMemo(() => getLinks(dependencies), [dependencies]);
  const isLimitReached = isDeclarationFull(dependencies);

  const onChangeLinks = useCallback(
    (next: ResourceDependency[] = []) => onChange(mergeLinks(dependencies, next)),
    [dependencies, onChange],
  );

  const onOpenAdd = useCallback(() => setModal({}), []);
  const onCloseModal = useCallback(() => setModal(null), []);

  const onOpenEdit = useCallback(
    (link?: ResourceDependency) => {
      const index = link ? links.indexOf(link) : -1;
      if (index >= 0) {
        setModal({ index });
      }
    },
    [links],
  );

  const onDuplicate = useCallback(
    (link?: ResourceDependency) => {
      const index = link ? links.indexOf(link) : -1;
      if (!link || index < 0 || isLimitReached) {
        return;
      }
      const linkId = getCopyLinkId(
        link.link_id,
        (dependencies ?? []).map((current) => current.link_id),
      );
      onChangeLinks(insertDependencyAfter(links, index, { ...link, link_id: linkId }));
    },
    [links, dependencies, isLimitReached, onChangeLinks],
  );

  const onRemove = useCallback(
    (link?: ResourceDependency) => {
      const index = link ? links.indexOf(link) : -1;
      if (index >= 0) {
        onChangeLinks(removeDependency(links, index));
      }
    },
    [links, onChangeLinks],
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
