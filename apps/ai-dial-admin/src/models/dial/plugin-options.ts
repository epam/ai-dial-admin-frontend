import { EntitiesI18nKey } from '@/src/constants/i18n';

export interface PluginOptions {
  options: string[];
  error?: EntitiesI18nKey;
  targetsByName?: Record<string, string[] | null>;
}
