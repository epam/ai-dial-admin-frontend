import { useEffect, useState } from 'react';

import { getPackageOptions } from '@/src/app/[lang]/platform-inference-packages/actions';
import { PackageOption } from '@/src/components/Assets/Platform/InferencePackages/models';

interface PackageOptions {
  packages: PackageOption[];
  isLoading: boolean;
}

/** The packages a policy can name, loaded once while `isActive`. A failed read shows as no packages. */
export const usePackageOptions = (isActive: boolean): PackageOptions => {
  const [state, setState] = useState<PackageOptions>({ packages: [], isLoading: false });

  useEffect(() => {
    if (!isActive) return;

    let isCancelled = false;
    const load = async () => {
      setState((current) => ({ ...current, isLoading: true }));
      let packages: PackageOption[] = [];
      try {
        packages = (await getPackageOptions()) ?? [];
      } catch {
        packages = [];
      }
      if (!isCancelled) setState({ packages, isLoading: false });
    };

    void load();
    return () => {
      isCancelled = true;
    };
  }, [isActive]);

  return state;
};
