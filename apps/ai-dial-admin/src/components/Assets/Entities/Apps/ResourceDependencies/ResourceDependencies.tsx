'use client';

import { FC, useCallback, useMemo, useState } from 'react';

import { SegmentedControl, SegmentedControlItem } from '@epam/ai-dial-ui-kit';

import { ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { DialApplication } from '@/src/models/dial/application';
import { AssetApp } from '@/src/models/dial/deployment-asset';
import { LinkTargetOptions, ResourceDependency } from '@/src/models/dial/resource-dependency';
import DelegatedLinks from './DelegatedLinks';
import { DependencyKind } from './models';
import Requests from './Requests';

interface Props {
  selectedApplication: DialApplication;
  originalApplication: AssetApp;
  /** Platform-bucket applications only: shows the `Requests | Delegated links` switcher; Core rejects a link elsewhere. */
  isLinksEnabled?: boolean;
  linkTargets?: LinkTargetOptions;
  isReadOnly?: boolean;
  onChangeApplication: (application: DialApplication) => void;
}

const ResourceDependencies: FC<Props> = ({
  selectedApplication,
  originalApplication,
  isLinksEnabled,
  linkTargets,
  isReadOnly,
  onChangeApplication,
}) => {
  const t = useI18n();
  const [kind, setKind] = useState(DependencyKind.Requests);

  const appPath = originalApplication.path ?? originalApplication._metadata?.path ?? '';

  const onChangeDependencies = useCallback(
    (resource_dependencies?: ResourceDependency[]) =>
      onChangeApplication({ ...selectedApplication, resource_dependencies }),
    [onChangeApplication, selectedApplication],
  );

  const kindOptions = useMemo<SegmentedControlItem<DependencyKind>[]>(
    () => [
      { value: DependencyKind.Requests, label: t(ResourceDependenciesI18nKey.Requests) },
      { value: DependencyKind.Links, label: t(ResourceDependenciesI18nKey.DelegatedLinks) },
    ],
    [t],
  );

  const isLinksView = isLinksEnabled && kind === DependencyKind.Links;

  return (
    <div className="flex flex-col h-full min-h-0">
      {isLinksEnabled && (
        <div className="mb-4">
          <SegmentedControl
            aria-label={t(ResourceDependenciesI18nKey.Switcher)}
            items={kindOptions}
            value={kind}
            onChange={setKind}
          />
        </div>
      )}
      {isLinksView ? (
        <DelegatedLinks
          dependencies={selectedApplication.resource_dependencies}
          targetOptions={linkTargets}
          isReadOnly={isReadOnly}
          onChange={onChangeDependencies}
        />
      ) : (
        <Requests
          dependencies={selectedApplication.resource_dependencies}
          savedDependencies={originalApplication.resource_dependencies}
          appPath={appPath}
          isReadOnly={isReadOnly}
          onChange={onChangeDependencies}
        />
      )}
    </div>
  );
};

export default ResourceDependencies;
