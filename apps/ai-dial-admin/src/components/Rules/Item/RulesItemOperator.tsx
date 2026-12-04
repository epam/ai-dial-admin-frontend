'use client';

import { FC } from 'react';

import { Badge, BadgeColor, BadgeVariant } from '@epam/ai-dial-ui-kit';

import { ROOT_FOLDER } from '@/src/constants/file';
import { BasicI18nKey, FoldersI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  folderName?: string;
  isEmpty: boolean;
  isReadonly: boolean;
}

const RulesItemOperator: FC<Props> = ({ folderName, isEmpty, isReadonly }) => {
  const t = useI18n();
  const message = !folderName
    ? t(FoldersI18nKey.NoPermissions)
    : folderName === ROOT_FOLDER
      ? t(FoldersI18nKey.AllRules)
      : t(FoldersI18nKey.NoRules);

  return (
    <div>
      {isEmpty && isReadonly ? (
        <span className="dial-small-text">{message}</span>
      ) : (
        <Badge label={t(BasicI18nKey.Or)} variant={BadgeVariant.Filled} color={BadgeColor.Blue} />
      )}
    </div>
  );
};

export default RulesItemOperator;
