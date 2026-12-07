'use client';

import { useCallback } from 'react';

import { ALL_MODELS, NO_PACKAGE, UNKNOWN_PACKAGE } from '@/src/components/Analytics/Usage/Packages/grants';
import { AnalyticsPackagesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

const NAME_KEY: Record<string, AnalyticsPackagesI18nKey> = {
  [ALL_MODELS]: AnalyticsPackagesI18nKey.AllModels,
  [NO_PACKAGE]: AnalyticsPackagesI18nKey.NoPackage,
  [UNKNOWN_PACKAGE]: AnalyticsPackagesI18nKey.UnknownPackage,
};

export const usePackageName = (): ((label: string) => string) => {
  const t = useI18n();
  return useCallback((label: string) => (NAME_KEY[label] ? t(NAME_KEY[label]) : label), [t]);
};
