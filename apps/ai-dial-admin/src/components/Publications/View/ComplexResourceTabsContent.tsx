'use client';

import { FC } from 'react';

import { ProjectStaging } from '@/src/components/Assets/Artifacts/Projects/View/models';
import { SkillStaging } from '@/src/components/Assets/Artifacts/Skills/Explorer/use-skill-staging';
import ProjectProperties from '@/src/components/Publications/Properties/ProjectProperties';
import SkillProperties from '@/src/components/Publications/Properties/SkillProperties';
import { ProjectFolderProvider } from '@/src/context/assets/ProjectFolderContext';
import { SkillFolderProvider } from '@/src/context/assets/SkillFolderContext';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { ProjectPublication, Publication, SkillPublication } from '@/src/models/dial/publications';
import { DialRule } from '@/src/models/dial/rule';
import { ProjectContextLimits } from '@/src/models/project-context';
import { ApplicationRoute } from '@/src/types/routes';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import PublicationInfoHeader from './InfoHeader';
import PublicationPermissions from './Permissions';

interface Props {
  view: ApplicationRoute.SkillPublications | ApplicationRoute.ProjectPublications;
  activeTab: EntityViewTab;
  selectedPublication: Publication;
  onChange: (publication: Publication) => void;
  isPermissionsChanged: boolean;
  currentRules: DialRule[];
  skillStaging: SkillStaging;
  projectStaging: ProjectStaging;
  projectLimits: ProjectContextLimits;
}

/**
 * Tab content for Skill and Project publications. Skill has `Properties` (the publication fields above the skill
 * file explorer) and `Permissions`; Project has `Properties` (Description, Instructions, Context) and `Permissions`.
 * The other publication types render through the generic `TabsContent`.
 */
const ComplexResourceTabsContent: FC<Props> = ({
  view,
  activeTab,
  selectedPublication,
  onChange,
  isPermissionsChanged,
  currentRules,
  skillStaging,
  projectStaging,
  projectLimits,
}) => {
  const isReadOnlyAdmin = useIsReadOnlyAdmin();

  return (
    <>
      {activeTab === EntityViewTab.Properties && (
        <div className="flex flex-col h-full">
          <PublicationInfoHeader view={view} entity={selectedPublication} />

          {view === ApplicationRoute.SkillPublications && (
            <SkillFolderProvider>
              <SkillProperties
                publication={selectedPublication as SkillPublication}
                onChange={onChange as (p: SkillPublication) => void}
                staging={skillStaging}
                disabled={isReadOnlyAdmin}
              />
            </SkillFolderProvider>
          )}
          {view === ApplicationRoute.ProjectPublications && (
            <ProjectFolderProvider>
              <ProjectProperties
                publication={selectedPublication as ProjectPublication}
                onChange={onChange as (p: ProjectPublication) => void}
                staging={projectStaging}
                limits={projectLimits}
                // Edits typed before PROJECT.md arrives would be discarded by it, so the fields wait.
                disabled={isReadOnlyAdmin || !projectStaging.isLoaded}
              />
            </ProjectFolderProvider>
          )}
        </div>
      )}

      {activeTab === EntityViewTab.Permissions && (
        <PublicationPermissions
          selectedPublication={selectedPublication}
          onChange={onChange}
          isPermissionsChanged={isPermissionsChanged}
          currentRules={currentRules}
        />
      )}
    </>
  );
};

export default ComplexResourceTabsContent;
