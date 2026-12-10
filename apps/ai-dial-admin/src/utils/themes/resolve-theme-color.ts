import { newTokensMap } from '@/src/utils/themes/constant';

export const resolveThemeColor = (colors: Record<string, string>, key: string): string | undefined => {
  const newToken = newTokensMap[key as keyof typeof newTokensMap];
  return (newToken && colors[newToken]) ?? colors[key];
};
