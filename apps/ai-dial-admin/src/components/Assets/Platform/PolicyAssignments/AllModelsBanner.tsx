'use client';

import { Notification, NotificationType, NotificationVariant } from '@epam/ai-dial-ui-kit';
import { FC } from 'react';

import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  count: number;
}

/** Tells the admin that "All models" is not a list to pick from: every model counts, today's and later ones. */
const AllModelsBanner: FC<Props> = ({ count }) => {
  const t = useI18n();

  return (
    <Notification
      type={NotificationType.SectionMessage}
      variant={NotificationVariant.Info}
      message={t(PolicyAssignmentsI18nKey.AllModelsPermitted, { count: String(count) })}
    />
  );
};

export default AllModelsBanner;
