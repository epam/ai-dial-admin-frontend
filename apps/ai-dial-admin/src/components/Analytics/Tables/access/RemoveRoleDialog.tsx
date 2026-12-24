'use client';

import { ConfirmationPopup, ConfirmationPopupVariant } from '@epam/ai-dial-ui-kit';
import { FC, useState } from 'react';

import { PRIVILEGE_COLUMNS } from '@/src/components/Analytics/Tables/access/constants';
import { AccessChangeOutcome, PrivilegeMark, RoleRow } from '@/src/components/Analytics/Tables/access/models';
import { summarizeFilter } from '@/src/components/Analytics/Tables/access/row-limit';
import { columnsPolicyText, roleLabel } from '@/src/components/Analytics/Tables/access/utils';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { AnalyticsEntityField } from '@/src/models/analytics/entity';
import { ColumnSelector } from '@/src/models/analytics/table';
import { getSuccessNotification } from '@/src/utils/notification';

interface Props {
  tableName: string;
  row: RoleRow;
  fields: AnalyticsEntityField[];
  // The failure notification has been shown by the caller.
  onRemove: (role: string) => Promise<AccessChangeOutcome>;
  onClose: () => void;
}

const RemoveRoleDialog: FC<Props> = ({ tableName, row, fields, onRemove, onClose }) => {
  const t = useI18n();
  const { showNotification } = useNotification();
  const [isRemoving, setIsRemoving] = useState(false);

  const onConfirm = async () => {
    setIsRemoving(true);
    const outcome = await onRemove(row.role);
    setIsRemoving(false);
    if (outcome === AccessChangeOutcome.Failed) return;

    if (outcome === AccessChangeOutcome.Done) {
      showNotification(getSuccessNotification(t(AnalyticsTableAccessI18nKey.RoleRemoved)));
    }
    onClose();
  };

  const privileges = PRIVILEGE_COLUMNS.filter(({ key }) => row.marks[key] !== PrivilegeMark.None)
    .map(({ label }) => t(label))
    .join(', ');
  const isColumnsNarrowed =
    row.columns != null && (Array.isArray(row.columns) || row.columns.selector !== ColumnSelector.All);
  const details: Array<[AnalyticsTableAccessI18nKey, string]> = [[AnalyticsTableAccessI18nKey.RemoveTable, tableName]];
  if (privileges) details.push([AnalyticsTableAccessI18nKey.RemoveAccess, privileges]);
  if (row.filter != null) {
    details.push([AnalyticsTableAccessI18nKey.RemoveRowLimit, summarizeFilter(row.filter, fields, t)]);
  }
  if (row.columns && isColumnsNarrowed) {
    details.push([AnalyticsTableAccessI18nKey.ColumnAccess, columnsPolicyText(row.columns, t)]);
  }

  return (
    <ConfirmationPopup
      open
      variant={ConfirmationPopupVariant.Danger}
      header={t(AnalyticsTableAccessI18nKey.RemoveTitle, {
        role: roleLabel(row.role, t(AnalyticsTableAccessI18nKey.EveryoneLabel)),
      })}
      confirmLabel={t(AnalyticsTableAccessI18nKey.RemoveRole)}
      isLoading={isRemoving}
      onConfirm={() => void onConfirm()}
      onCancel={onClose}
      description={
        <div className="flex flex-col gap-3">
          <dl className="grid grid-cols-[96px_1fr] gap-x-3 gap-y-1 dial-small-text">
            {details.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-secondary">{t(label)}</dt>
                <dd className="break-words">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="dial-small-text">{t(AnalyticsTableAccessI18nKey.RemoveWarning)}</p>
        </div>
      }
      onClose={onClose}
    />
  );
};

export default RemoveRoleDialog;
