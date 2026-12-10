'use client';

import { FC, ReactElement, useCallback, useEffect, useState } from 'react';

import FilterEditorPopover from '@/src/components/Common/FilterEditor/FilterEditorPopover';
import { FilterOption, FilterOptions, PackagesFilterDraft } from '@/src/components/Analytics/Usage/Packages/models';
import PackagesFilterEditor from '@/src/components/Analytics/Usage/Packages/PackagesFilterEditor';

interface Props {
  initial: PackagesFilterDraft;
  fieldOptions: FilterOption[];
  options: FilterOptions;
  onCommit: (draft: PackagesFilterDraft) => void;
  children: ReactElement;
}

const PackagesFilterControl: FC<Props> = ({ initial, fieldOptions, options, onCommit, children }) => {
  const [draft, setDraft] = useState(initial);

  useEffect(() => setDraft(initial), [initial]);

  const onCommitDraft = useCallback(() => onCommit(draft), [draft, onCommit]);
  const onCancel = useCallback(() => setDraft(initial), [initial]);

  return (
    <FilterEditorPopover
      isComplete={draft.values.length > 0}
      onCommit={onCommitDraft}
      onCancel={onCancel}
      editor={(onClose) => (
        <PackagesFilterEditor
          draft={draft}
          fieldOptions={fieldOptions}
          valueOptions={options[draft.field]}
          onChange={setDraft}
          onClose={onClose}
        />
      )}
    >
      {children}
    </FilterEditorPopover>
  );
};

export default PackagesFilterControl;
