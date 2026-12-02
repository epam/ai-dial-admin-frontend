'use client';

import { useEffect, useState } from 'react';

import { getPluginProviders } from '@/src/app/[lang]/platform-plugins/actions';
import { PluginProvidersState } from '@/src/components/Assets/Platform/Plugins/models';

export const usePluginProviders = (): PluginProvidersState => {
  const [state, setState] = useState<PluginProvidersState>({ providers: [], isLoading: true, hasError: false });

  useEffect(() => {
    let isActive = true;

    const loadProviders = async () => {
      try {
        const result = await getPluginProviders();
        if (!isActive) return;
        setState({
          providers: result.success ? (result.response ?? []) : [],
          isLoading: false,
          hasError: !result.success,
        });
      } catch {
        if (isActive) setState({ providers: [], isLoading: false, hasError: true });
      }
    };

    void loadProviders();
    return () => {
      isActive = false;
    };
  }, []);

  return state;
};
