import { useEffect, useMemo, useState } from 'react';

import { getAliases, getConfigFileAliases } from '@/src/app/[lang]/assets-aliases/actions';
import { DeploymentKind } from '@/src/components/Assets/Platform/InferencePackages/constants';
import { DeploymentRow } from '@/src/components/Assets/Platform/InferencePackages/models';
import { readNames, useModelNames } from '@/src/components/Assets/Platform/PolicyAssignments/use-model-names';
import { ROOT_FOLDER } from '@/src/constants/file';
import { DialFileNodeType } from '@/src/models/dial/file';
import { toPublicAliasMember } from '@/src/utils/packages/members';
import { PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';

interface DeploymentRows {
  rows: DeploymentRow[];
  isLoading: boolean;
}

interface AliasNames {
  config: string[];
  platform: string[];
  public: string[];
}

const NO_ALIASES: AliasNames = { config: [], platform: [], public: [] };

const readBucketAliases = (bucket: string) =>
  readNames(
    async () => getAliases(`${bucket}/`).then((items) => items ?? undefined),
    (item) => (item.nodeType === DialFileNodeType.FOLDER ? undefined : item.name),
  );

const byLabel = (a: DeploymentRow, b: DeploymentRow): number => a.label.localeCompare(b.label);

/**
 * Everything a package can list: the platform and config-file models, and the aliases of the config file, of the
 * platform bucket and of the public bucket. A public alias is identified by its url, the name Core matches a budget
 * against, so a public and a platform alias of one bare name stay two rows. One source failing only shortens the list.
 */
export const useDeploymentRows = (isActive: boolean): DeploymentRows => {
  const { names: modelNames, isLoading: isModelsLoading } = useModelNames(isActive);
  const [aliases, setAliases] = useState<AliasNames>(NO_ALIASES);
  const [isAliasesLoading, setIsAliasesLoading] = useState(false);

  useEffect(() => {
    if (!isActive) return;

    let isCancelled = false;
    const load = async () => {
      setIsAliasesLoading(true);
      const [config, platform, publicNames] = await Promise.all([
        readNames(
          async () => {
            const result = await getConfigFileAliases();
            return result.success ? result.data : undefined;
          },
          (name) => name,
        ),
        readBucketAliases(PLATFORM_ROOT_FOLDER),
        readBucketAliases(ROOT_FOLDER),
      ]);
      if (isCancelled) return;
      setAliases({ config, platform, public: publicNames });
      setIsAliasesLoading(false);
    };

    void load();
    return () => {
      isCancelled = true;
    };
  }, [isActive]);

  const rows = useMemo<DeploymentRow[]>(() => {
    const byId = new Map<string, DeploymentRow>();
    const add = (row: DeploymentRow) => byId.set(row.id, row);

    modelNames.forEach((name) => add({ id: name, label: name, kind: DeploymentKind.Model }));
    [...aliases.config, ...aliases.platform].forEach((name) =>
      add({ id: name, label: name, kind: DeploymentKind.Alias }),
    );
    aliases.public.forEach((name) => add({ id: toPublicAliasMember(name), label: name, kind: DeploymentKind.Alias }));

    return [...byId.values()].sort(byLabel);
  }, [modelNames, aliases]);

  return { rows, isLoading: isModelsLoading || isAliasesLoading };
};
