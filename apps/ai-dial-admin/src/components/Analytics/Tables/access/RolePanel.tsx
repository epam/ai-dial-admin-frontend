'use client';

import {
  Button,
  ButtonAppearance,
  ButtonVariant,
  CaptionText,
  CloseButton,
  ConfirmationPopup,
  ConfirmationPopupVariant,
  EllipsisTooltip,
  Label,
  Notification,
  NotificationType,
  NotificationVariant,
  RadioGroup,
} from '@epam/ai-dial-ui-kit';
import { FC, useEffect, useMemo, useRef } from 'react';

import PermissionsFields from '@/src/components/Analytics/Tables/access/PermissionsFields';
import RoleColumnsField from '@/src/components/Analytics/Tables/access/RoleColumnsField';
import RoleField from '@/src/components/Analytics/Tables/access/RoleField';
import RowAccessEditor from '@/src/components/Analytics/Tables/access/RowAccessEditor';
import { ColumnsAccess, RowsAccess } from '@/src/components/Analytics/Tables/access/models';
import { useRoleEntry } from '@/src/components/Analytics/Tables/access/use-role-entry';
import { TableAccessState } from '@/src/components/Analytics/Tables/access/use-table-access';
import { readableFields, roleLabel } from '@/src/components/Analytics/Tables/access/utils';
import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { AnalyticsTableAccessI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { AnalyticsTable, AnalyticsTableColumn } from '@/src/models/analytics/table';

interface Props {
  tableName: string;
  columns: AnalyticsTableColumn[];
  isSystem: boolean;
  isEnrichment: boolean;
  enrichments: AnalyticsTable[];
  hasEnrichmentsFailed: boolean;
  access: TableAccessState;
  role: string | null;
  onStored: (role: string) => void;
  onDelete: (role: string) => void;
  onClose: () => void;
}

const RolePanel: FC<Props> = ({
  tableName,
  columns,
  isSystem,
  isEnrichment,
  enrichments,
  hasEnrichmentsFailed,
  access,
  role: storedRole,
  onStored,
  onDelete,
  onClose,
}) => {
  const t = useI18n();
  const panelRef = useRef<HTMLDivElement>(null);
  const isNew = storedRole === null;
  const entry = useRoleEntry({ access, storedRole, isSystem, isEnrichment, onStored, onClose });
  const { draft, isConflict } = entry;

  useEffect(() => {
    panelRef.current
      ?.querySelector<HTMLElement>('[role="combobox"], input:not(:disabled), textarea:not(:disabled)')
      ?.focus();
  }, []);

  const fields = useMemo(() => readableFields(tableName, columns, enrichments), [tableName, columns, enrichments]);
  const takenRoles = useMemo(() => Object.keys(access.roles), [access.roles]);

  const title = t(isNew ? AnalyticsTableAccessI18nKey.AddRole : AnalyticsTableAccessI18nKey.RoleDetails);
  const isReadShown = draft.canRead && !isEnrichment;
  const isColumnsNarrowed = draft.columnsAccess !== ColumnsAccess.All;
  const derivedTablesNote = <CaptionText text={t(AnalyticsTableAccessI18nKey.DerivedTablesNote)} />;

  return (
    <div
      ref={panelRef}
      role="region"
      aria-label={title}
      className="flex min-h-0 shrink-0 flex-col rounded-tl-xl bg-layer-raised-subtle p-6 shadow-md lg:w-[480px]"
    >
      <div className="mb-6 flex items-center justify-between">
        <h2 className="dial-h3-text text-primary">{title}</h2>
        <CloseButton onClose={onClose} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-auto">
        {isConflict && (
          <Notification
            role="alert"
            type={NotificationType.SectionMessage}
            variant={NotificationVariant.Error}
            message={t(AnalyticsTableAccessI18nKey.ConflictMessage)}
            action={
              <Button
                variant={ButtonVariant.Neutral}
                appearance={ButtonAppearance.Outlined}
                label={t(AnalyticsTableAccessI18nKey.ReloadRole)}
                disabled={entry.isSaving}
                onClick={() => void entry.onReload()}
              />
            }
          />
        )}
        {isNew ? (
          <RoleField
            role={entry.role}
            takenRoles={takenRoles}
            isDisabled={entry.isSaving || isConflict}
            onChange={entry.onChangeRole}
          />
        ) : (
          <div className="flex min-w-0 flex-col gap-1">
            <Label label={t(AnalyticsTableAccessI18nKey.ColRole)} />
            <EllipsisTooltip
              className="dial-small-text"
              text={roleLabel(entry.role, t(AnalyticsTableAccessI18nKey.EveryoneLabel))}
            />
          </div>
        )}
        {!!entry.role && (
          <PermissionsFields
            draft={draft}
            locks={entry.locks}
            grants={entry.grants}
            isDisabled={isConflict}
            onChange={entry.onChange}
          />
        )}
        {!!entry.role && isReadShown && (
          <>
            <div className="flex flex-col gap-2">
              <RadioGroup
                labelProps={{
                  label: t(AnalyticsTableAccessI18nKey.ColumnAccess),
                  caption: t(AnalyticsTableAccessI18nKey.ColumnsScope),
                }}
                ariaLabel={t(AnalyticsTableAccessI18nKey.ColumnAccess)}
                value={draft.columnsAccess}
                disabled={isConflict}
                items={[
                  {
                    value: ColumnsAccess.All,
                    label: t(AnalyticsTableAccessI18nKey.AllColumns),
                    content: (
                      <Notification
                        type={NotificationType.SectionMessage}
                        variant={NotificationVariant.Info}
                        message={t(AnalyticsTableAccessI18nKey.AllColumnsNotice)}
                      />
                    ),
                  },
                  { value: ColumnsAccess.NonSensitive, label: t(AnalyticsTableAccessI18nKey.NonSensitiveColumns) },
                  {
                    value: ColumnsAccess.Specific,
                    label: t(AnalyticsTableAccessI18nKey.SpecificColumns),
                    content: (
                      <RoleColumnsField
                        key={entry.resetCount}
                        tableName={tableName}
                        fields={fields}
                        selected={draft.columns}
                        hasEnrichmentsFailed={hasEnrichmentsFailed}
                        onChange={(next) => entry.onChange({ columns: next })}
                      />
                    ),
                  },
                ]}
                onChange={(next) => entry.onChange({ columnsAccess: next as ColumnsAccess })}
              />
              {isColumnsNarrowed && derivedTablesNote}
            </div>
            <div className="flex flex-col gap-2">
              <RadioGroup
                labelProps={{
                  label: t(AnalyticsTableAccessI18nKey.RowAccess),
                  caption: t(AnalyticsTableAccessI18nKey.RowsScope),
                }}
                ariaLabel={t(AnalyticsTableAccessI18nKey.RowAccess)}
                value={draft.rowsAccess}
                disabled={isConflict}
                items={[
                  { value: RowsAccess.All, label: t(AnalyticsTableAccessI18nKey.AllRows) },
                  {
                    value: RowsAccess.Specific,
                    label: t(AnalyticsTableAccessI18nKey.SpecificRows),
                    content: (
                      <RowAccessEditor
                        key={entry.resetCount}
                        tableName={tableName}
                        columns={columns}
                        filter={draft.filter}
                        highlightedField={entry.highlightedField}
                        onChange={(filter) => entry.onChange({ filter })}
                      />
                    ),
                  },
                ]}
                onChange={(next) => entry.onChange({ rowsAccess: next as RowsAccess })}
              />
              {entry.isWideOpen && (
                <Notification
                  role="status"
                  type={NotificationType.SectionMessage}
                  variant={NotificationVariant.Warning}
                  message={t(AnalyticsTableAccessI18nKey.EveryoneAllRowsWarning)}
                />
              )}
              {!isColumnsNarrowed && draft.rowsAccess === RowsAccess.Specific && derivedTablesNote}
            </div>
          </>
        )}
      </div>
      <div className="mt-6 flex items-center justify-between gap-3">
        <div>
          {!isNew && (
            <RemoveButton
              label={t(ButtonsI18nKey.Delete)}
              appearance={ButtonAppearance.Ghost}
              disabled={entry.isSaving}
              onClick={() => onDelete(entry.role)}
            />
          )}
        </div>
        <div className="flex gap-3">
          <Button
            variant={ButtonVariant.Primary}
            appearance={ButtonAppearance.Ghost}
            label={t(ButtonsI18nKey.Cancel)}
            onClick={onClose}
          />
          <Button
            variant={ButtonVariant.Neutral}
            label={t(isNew ? ButtonsI18nKey.Add : ButtonsI18nKey.Apply)}
            disabled={!entry.canSave}
            onClick={entry.onSave}
          />
        </div>
      </div>
      {entry.isConfirmOpen && (
        <ConfirmationPopup
          open
          variant={ConfirmationPopupVariant.Danger}
          header={t(AnalyticsTableAccessI18nKey.EveryoneConfirmTitle)}
          description={t(AnalyticsTableAccessI18nKey.EveryoneConfirmDescription)}
          confirmLabel={t(AnalyticsTableAccessI18nKey.EveryoneConfirmGrant)}
          cancelLabel={t(AnalyticsTableAccessI18nKey.EveryoneConfirmSetLimit)}
          onConfirm={entry.onConfirm}
          onCancel={entry.onLimitRows}
          onClose={entry.onCloseConfirm}
        />
      )}
    </div>
  );
};

export default RolePanel;
