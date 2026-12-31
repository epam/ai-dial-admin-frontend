'use client';

import { NoDataContent } from '@epam/ai-dial-ui-kit';
import { FC } from 'react';

import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

const NoMatchingRoles: FC = () => {
  const t = useI18n();

  return (
    <NoDataContent
      live
      title={t(AnalyticsTableAccessI18nKey.NoMatches)}
      description={t(AnalyticsTableAccessI18nKey.NoMatchesDescription)}
    />
  );
};

export default NoMatchingRoles;
