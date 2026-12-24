'use client';

import { FC, useMemo } from 'react';

import { Select } from '@epam/ai-dial-ui-kit';

import { EVERYONE_ROLE } from '@/src/components/Analytics/Tables/access/constants';
import { useRoleCatalog } from '@/src/components/Analytics/Tables/access/use-role-catalog';
import { AnalyticsTableAccessI18nKey, BasicI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { CONFIG_ENTITY_ORIGIN_LABEL } from '@/src/utils/config-entities/source-column';

interface Props {
  role: string;
  takenRoles: string[];
  isDisabled: boolean;
  onChange: (role: string) => void;
}

const RoleField: FC<Props> = ({ role, takenRoles, isDisabled, onChange }) => {
  const t = useI18n();
  const { roles, isLoading } = useRoleCatalog(true);

  const options = useMemo(() => {
    const everyone = {
      value: EVERYONE_ROLE,
      label: t(AnalyticsTableAccessI18nKey.EveryoneLabel),
      description: t(AnalyticsTableAccessI18nKey.EveryoneDescription),
    };
    const catalog = roles
      .filter(({ name }) => name !== EVERYONE_ROLE)
      .map(({ name, origin }) => ({ value: name, label: name, description: CONFIG_ENTITY_ORIGIN_LABEL[origin] }));

    return [everyone, ...catalog].filter(({ value }) => value === role || !takenRoles.includes(value));
  }, [roles, role, takenRoles, t]);

  return (
    <Select
      labelProps={{ label: t(AnalyticsTableAccessI18nKey.ColRole), required: true }}
      placeholder={t(AnalyticsTableAccessI18nKey.RolePlaceholder)}
      options={options}
      value={role}
      searchable
      searchPlaceholder={t(BasicI18nKey.Search)}
      caption={isLoading ? t(BasicI18nKey.Loading) : undefined}
      disabled={isDisabled}
      onChange={(next) => onChange(next as string)}
    />
  );
};

export default RoleField;
