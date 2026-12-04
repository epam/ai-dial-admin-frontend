'use client';

import { FC, useMemo, useState } from 'react';

import { CaptionText, Input, Popup, PopupSize, Select } from '@epam/ai-dial-ui-kit';
import { ColDef } from 'ag-grid-community';

import { getFormPopupButtons } from '@/src/components/Common/FormPopup/utils';
import RadioNameCellRenderer from '@/src/components/Grid/CellRenderers/RadioNameCellRenderer';
import RadioSelectGrid from '@/src/components/Grid/GridView/RadioSelectGrid';
import { ButtonsI18nKey, ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { LinkTargetOptions, LinkTargetType } from '@/src/models/dial/resource-dependency';
import { LinkFormValues, TargetRow } from './models';
import { fromTargetKey, toTargetKey } from './utils/link-form';
import { hasLinkErrors, validateLink } from './utils/validate-link';

interface Props {
  isEdit?: boolean;
  initialValues: LinkFormValues;
  /** Link IDs of every other entry of the declaration, requests included. */
  otherLinkIds: string[];
  targetOptions?: LinkTargetOptions;
  onClose: () => void;
  onConfirm: (values: LinkFormValues) => void;
}

const TARGET_GRID_HEIGHT = 540;

const TYPE_LABEL_KEYS: Record<LinkTargetType, ResourceDependenciesI18nKey> = {
  [LinkTargetType.Model]: ResourceDependenciesI18nKey.TypeModel,
  [LinkTargetType.Application]: ResourceDependenciesI18nKey.TypeApplication,
  [LinkTargetType.Router]: ResourceDependenciesI18nKey.TypeRouter,
  [LinkTargetType.Alias]: ResourceDependenciesI18nKey.TypeAlias,
};

const DelegatedLinkModal: FC<Props> = ({ isEdit, initialValues, otherLinkIds, targetOptions, onClose, onConfirm }) => {
  const t = useI18n();
  const [values, setValues] = useState(initialValues);
  const [isLinkIdTouched, setIsLinkIdTouched] = useState(false);

  const errors = useMemo(() => validateLink(values, otherLinkIds), [values, otherLinkIds]);
  const linkIdError = isLinkIdTouched && errors.linkId ? t(errors.linkId.key) : undefined;

  const typeOptions = useMemo(
    () => Object.values(LinkTargetType).map((type) => ({ value: type, label: t(TYPE_LABEL_KEYS[type]) })),
    [t],
  );

  const publicMarker = t(ResourceDependenciesI18nKey.PublicAlias);
  const selectedKey = values.rawUrl && !values.type ? values.rawUrl : toTargetKey(values.name, values.isPublic);
  const hasTarget = !!values.rawUrl || (!!values.type && !!values.name);

  const targetRows = useMemo<TargetRow[]>(() => {
    const listed = (values.type ? targetOptions?.options[values.type] : undefined) ?? [];
    const rows = listed.map(({ name, isPublic = false }) => ({
      key: toTargetKey(name, isPublic),
      label: isPublic ? `${name} (${publicMarker})` : name,
    }));
    // The current target stays visible even when the lists do not offer it (Core does not check that it exists).
    if (hasTarget && !rows.some(({ key }) => key === selectedKey)) {
      rows.unshift({ key: selectedKey, label: values.rawUrl && !values.type ? values.rawUrl : values.name });
    }
    return rows;
  }, [values, targetOptions, publicMarker, hasTarget, selectedKey]);

  const columnDefs = useMemo<ColDef<TargetRow>[]>(
    () => [
      {
        field: 'label',
        headerName: t(ResourceDependenciesI18nKey.LinkTarget),
        flex: 1,
        sortable: false,
        suppressMovable: true,
        cellRenderer: RadioNameCellRenderer,
        cellRendererParams: { groupName: 'delegated-link-target', idField: 'key', iconSize: 32 },
        tooltipValueGetter: () => undefined,
      },
    ],
    [t],
  );

  const isTypeUnavailable = !!values.type && !!targetOptions?.unavailable.includes(values.type);

  const onChangeType = (next: string | string[]) =>
    setValues((current) => ({
      ...current,
      type: next as LinkTargetType,
      name: '',
      isPublic: false,
      rawUrl: undefined,
    }));

  const onChangeTarget = ({ key }: TargetRow) => {
    if (values.rawUrl && !values.type) {
      return;
    }
    setValues((current) => ({ ...current, ...fromTargetKey(key), rawUrl: undefined }));
  };

  return (
    <Popup
      open
      onClose={onClose}
      header={t(isEdit ? ResourceDependenciesI18nKey.EditLink : ResourceDependenciesI18nKey.AddLink)}
      portalId="delegatedLinkModal"
      size={PopupSize.Md}
      mainButtons={getFormPopupButtons({
        cancelLabel: t(ButtonsI18nKey.Cancel),
        submitLabel: t(isEdit ? ButtonsI18nKey.Save : ButtonsI18nKey.Add),
        isSubmitDisabled: hasLinkErrors(errors),
        onCancel: onClose,
        onSubmit: () => onConfirm(values),
      })}
    >
      <div className="flex flex-col gap-4 dial-small-text px-6 py-4">
        <Input
          id="delegatedLinkId"
          labelProps={{ label: t(ResourceDependenciesI18nKey.LinkId), required: true }}
          value={values.linkId}
          error={linkIdError}
          invalid={!!linkIdError}
          onChange={(linkId) => {
            setValues((current) => ({ ...current, linkId: linkId ?? '' }));
            setIsLinkIdTouched(true);
          }}
        />
        <Select
          id="delegatedLinkType"
          labelProps={{ label: t(ResourceDependenciesI18nKey.LinkType), required: true }}
          options={typeOptions}
          value={values.type}
          onChange={onChangeType}
        />
        <div role="group" aria-labelledby="delegatedLinkTargetLabel" className="flex flex-col gap-2">
          <div className="flex flex-col" style={{ height: TARGET_GRID_HEIGHT }}>
            <RadioSelectGrid
              data={targetRows}
              columnDefs={columnDefs}
              idField="key"
              selectedId={hasTarget ? selectedKey : undefined}
              emptyTitle={t(
                values.type || values.rawUrl
                  ? ResourceDependenciesI18nKey.NoTargets
                  : ResourceDependenciesI18nKey.LinkTargetPlaceholder,
              )}
              isRadioInNameColumn
              onSelect={onChangeTarget}
            />
          </div>
        </div>
        {isTypeUnavailable && values.type && (
          <CaptionText
            text={t(ResourceDependenciesI18nKey.TargetOptionsUnavailable, {
              type: t(TYPE_LABEL_KEYS[values.type]),
            })}
          />
        )}
        <CaptionText text={t(ResourceDependenciesI18nKey.LinksHint)} />
      </div>
    </Popup>
  );
};

export default DelegatedLinkModal;
