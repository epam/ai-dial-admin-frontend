import { Badge, Spinner } from '@epam/ai-dial-ui-kit';
import { FC } from 'react';

import { roleLabel } from '@/src/components/Analytics/Tables/access/utils';
import { AnalyticsTableAccessI18nKey, AnalyticsTablesI18nKey, TabsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  roles: string[];
  isLoading: boolean;
  isAccessReadable: boolean;
  hintKey: AnalyticsTablesI18nKey;
  emptyKey: AnalyticsTablesI18nKey;
  unreadableKey: AnalyticsTablesI18nKey;
  adminKey?: AnalyticsTablesI18nKey;
  sourceTable?: string;
}

const LOADER_SIZE = 18;

const ConnectRoles: FC<Props> = ({
  roles,
  isLoading,
  isAccessReadable,
  hintKey,
  emptyKey,
  unreadableKey,
  adminKey,
  sourceTable,
}) => {
  const t = useI18n();

  if (isLoading) {
    return <Spinner size={LOADER_SIZE} fullWidth={false} ariaLabel={t(AnalyticsTablesI18nKey.ConnectRolesLoading)} />;
  }

  const hasRoles = isAccessReadable && roles.length > 0;
  const noRolesKey = isAccessReadable ? emptyKey : unreadableKey;

  return (
    <>
      <p>{t(hasRoles ? hintKey : noRolesKey)}</p>
      {hasRoles && (
        <ul className="flex flex-wrap gap-2">
          {roles.map((role) => (
            <li key={role}>
              <Badge label={roleLabel(role, t(AnalyticsTableAccessI18nKey.EveryoneLabel))} />
            </li>
          ))}
        </ul>
      )}
      <p>
        {hasRoles && adminKey && <span>{t(adminKey)} </span>}
        <span>{t(AnalyticsTablesI18nKey.ConnectGrantRoles)}</span>{' '}
        <strong className="dial-small-paragraph-semi-text">{t(TabsI18nKey.Access)}</strong>{' '}
        <span>
          {sourceTable
            ? t(AnalyticsTablesI18nKey.ConnectGrantRolesSourceTab, { source: sourceTable })
            : t(AnalyticsTablesI18nKey.ConnectGrantRolesTab)}
        </span>
      </p>
    </>
  );
};

export default ConnectRoles;
