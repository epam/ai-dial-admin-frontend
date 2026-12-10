'use client';

import { FC, useCallback } from 'react';

import { CaptionText } from '@epam/ai-dial-ui-kit';

import DelegatedLinks from '@/src/components/Assets/Entities/Apps/ResourceDependencies/DelegatedLinks';
import { parseLinkUrl } from '@/src/components/Assets/Entities/Apps/ResourceDependencies/utils/link-url';
import { ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { RouterMode } from '@/src/models/dial/router';
import { DialRouterResource } from '@/src/models/dial/resource';
import { LinkTargetOptions, LinkTargetType, ResourceDependency } from '@/src/models/dial/resource-dependency';

interface Props {
  router: DialRouterResource;
  linkTargets?: LinkTargetOptions;
  onChange: (router: DialRouterResource) => void;
}

/**
 * A router holds delegated links only (Core rejects any other entry), so this tab has no requests, no switcher and
 * no admin consent. A router in decision mode never serves a router as a candidate, so Core ignores a link to one.
 */
const RouterResourceDependencies: FC<Props> = ({ router, linkTargets, onChange }) => {
  const t = useI18n();
  const isDecisionMode = router.mode === RouterMode.Decision;

  const onChangeDependencies = useCallback(
    (resourceDependencies?: ResourceDependency[]) => onChange({ ...router, resourceDependencies }),
    [onChange, router],
  );

  const getHint = useCallback(
    (link: ResourceDependency) =>
      isDecisionMode && parseLinkUrl(link.target?.url)?.type === LinkTargetType.Router
        ? t(ResourceDependenciesI18nKey.RouterLinkIgnoredInDecision)
        : undefined,
    [isDecisionMode, t],
  );

  return (
    <div className="flex flex-col h-full min-h-0">
      <CaptionText className="mb-4" text={t(ResourceDependenciesI18nKey.RouterTrustCaption)} />
      <DelegatedLinks
        dependencies={router.resourceDependencies}
        targetOptions={linkTargets}
        getHint={getHint}
        onChange={onChangeDependencies}
      />
    </div>
  );
};

export default RouterResourceDependencies;
