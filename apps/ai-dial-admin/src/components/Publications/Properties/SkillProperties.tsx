import { FC } from 'react';

import SkillExplorer from '@/src/components/Assets/Artifacts/Skills/Explorer/SkillExplorer';
import { SkillStaging } from '@/src/components/Assets/Artifacts/Skills/Explorer/use-skill-staging';
import { useSkillFolder } from '@/src/context/assets/SkillFolderContext';
import { SkillPublication } from '@/src/models/dial/publications';
import BaseProperties from './BaseProperties';

interface Props {
  publication: SkillPublication;
  onChange?: (publication: SkillPublication) => void;
  /** The skill's staged files, folders and `SKILL.md` edits, applied by the view when the publication is saved. */
  staging: SkillStaging;
  disabled?: boolean;
}

/**
 * `BaseProperties` still edits the standard name/folder/comment fields every publication type carries; below it the
 * skill itself is edited in the same file explorer `Assets > Skills` uses. The explorer works with the plain skill
 * resource, not the publication wrapper, so this component is what extracts it. Everything staged there is applied
 * (upload/delete against the skill's own Core routes) by `ComplexResourcePublicationView` once the publication has
 * saved.
 */
const SkillProperties: FC<Props> = ({ publication, onChange, staging, disabled }) => {
  const skill = publication.skillResources?.[0]?.skillResource;

  return (
    <div className="detail-body flex-1 min-h-0">
      <div className="w-full flex flex-col gap-y-8">
        <BaseProperties publication={publication} onChange={onChange} getContext={useSkillFolder} />
        {skill && <SkillExplorer skillPath={skill.path} staging={staging} isReadOnly={disabled} />}
      </div>
    </div>
  );
};

export default SkillProperties;
