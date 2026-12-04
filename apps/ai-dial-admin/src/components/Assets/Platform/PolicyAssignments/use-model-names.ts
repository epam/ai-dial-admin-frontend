import { useEffect, useState } from 'react';

import { getConfigFileModels, getModels } from '@/src/app/[lang]/platform-models/actions';
import { PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';

interface ModelNames {
  names: string[];
  isLoading: boolean;
}

/** One source failing or being empty only shortens the list: the other one still offers its models. */
export const readNames = async <T>(read: () => Promise<T[] | undefined>, toName: (item: T) => string | undefined) => {
  try {
    return ((await read()) ?? []).flatMap((item) => toName(item) ?? []);
  } catch {
    return [];
  }
};

/**
 * The names of every model a policy's `object` can list: the platform models stored in Core plus the ones its
 * config file declares. Both are read straight from Core, so no admin backend is needed. Loaded once while `isActive`.
 */
export const useModelNames = (isActive: boolean): ModelNames => {
  const [state, setState] = useState<ModelNames>({ names: [], isLoading: false });

  useEffect(() => {
    if (!isActive) return;

    let isCancelled = false;
    const load = async () => {
      setState((current) => ({ ...current, isLoading: true }));
      const [stored, configured] = await Promise.all([
        readNames(
          async () => getModels(`${PLATFORM_ROOT_FOLDER}/`).then((rows) => rows ?? undefined),
          (row) => row.name,
        ),
        readNames(
          async () => {
            const result = await getConfigFileModels();
            return result.success ? result.data : undefined;
          },
          (name) => name,
        ),
      ]);
      if (!isCancelled) setState({ names: [...new Set([...stored, ...configured])].sort(), isLoading: false });
    };

    void load();
    return () => {
      isCancelled = true;
    };
  }, [isActive]);

  return state;
};
