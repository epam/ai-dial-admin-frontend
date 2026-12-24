import { Badge, Spinner } from '@epam/ai-dial-ui-kit';
import { FC } from 'react';

import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  roles: string[];
  isLoading: boolean;
  isAccessReadable: boolean;
}

const LOADER_SIZE = 18;

const ConnectWriteRoles: FC<Props> = ({ roles, isLoading, isAccessReadable }) => {
  const t = useI18n();

  if (isLoading) {
    return <Spinner size={LOADER_SIZE} fullWidth={false} ariaLabel={t(AnalyticsTablesI18nKey.ConnectRolesLoading)} />;
  }
  if (!isAccessReadable) return <p>{t(AnalyticsTablesI18nKey.ConnectAdminWrites)}</p>;
  if (!roles.length) return <p>{t(AnalyticsTablesI18nKey.ConnectNoWriteRoles)}</p>;

  return (
    <>
      <p>{t(AnalyticsTablesI18nKey.ConnectWriteRolesHint)}</p>
      <ul className="flex flex-wrap gap-2">
        {roles.map((role) => (
          <li key={role}>
            <Badge label={role} />
          </li>
        ))}
      </ul>
      <p>{t(AnalyticsTablesI18nKey.ConnectAdminWrites)}</p>
    </>
  );
};

export default ConnectWriteRoles;
