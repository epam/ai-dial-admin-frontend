'use client';

import { Notification, NotificationType, NotificationVariant } from '@epam/ai-dial-ui-kit';
import { FC } from 'react';

import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

/** Tells the admin what a cap is not: it limits spending and never pays for a call. */
const CapHint: FC = () => {
  const t = useI18n();

  return (
    <Notification
      type={NotificationType.SectionMessage}
      variant={NotificationVariant.Info}
      message={t(PolicyAssignmentsI18nKey.CapHint)}
    />
  );
};

export default CapHint;
