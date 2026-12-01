'use client';

import { Input, Label, Select, Spinner } from '@epam/ai-dial-ui-kit';
import { FC, useCallback, useEffect, useMemo } from 'react';

import IdControl from '@/src/components/BaseControls/Id/Id';
import { PluginCreateEntity, PluginProvidersState } from '@/src/components/Assets/Platform/Plugins/models';
import { BasicI18nKey, EntityFieldsI18nKey, EntityPlaceholdersI18nKey, PluginI18nKey } from '@/src/constants/i18n';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { getControlClassName } from '@/src/utils/entities/view';

interface Props {
  entity: PluginCreateEntity;
  names: string[];
  isUniqueNameError?: boolean;
  onChangeEntity: (entity: PluginCreateEntity) => void;
  isModal?: boolean;
  providerState?: PluginProvidersState;
}

const PluginCreateProperties: FC<Props> = ({
  entity,
  names,
  isUniqueNameError,
  onChangeEntity,
  isModal,
  providerState,
}) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const { dispatch } = useSaveValidationContext();
  const controlClassName = getControlClassName(isModal);
  const providers = useMemo(() => providerState?.providers ?? [], [providerState?.providers]);
  const pluginId = typeof entity.pluginId === 'string' ? entity.pluginId : '';
  const selectedProvider = providers.find((provider) => provider.id === pluginId);
  const options = useMemo(() => {
    const loaded = providers.map((provider) => ({ value: provider.id, label: provider.id }));
    if (pluginId && !providers.some((provider) => provider.id === pluginId)) {
      return [{ value: pluginId, label: pluginId }, ...loaded];
    }
    return loaded;
  }, [pluginId, providers]);

  const onChangePluginId = useCallback(
    (value: string | string[]) => {
      const pluginId = typeof value === 'string' ? value : (value[0] ?? '');
      onChangeEntity({ ...entity, pluginId });
    },
    [entity, onChangeEntity],
  );

  useEffect(() => {
    dispatch({ type: ValidationActionType.SetField, field: 'pluginId', isValid: !!pluginId.trim() });
    return () => dispatch({ type: ValidationActionType.RemoveField, field: 'pluginId' });
  }, [dispatch, pluginId]);

  return (
    <div className="flex flex-col gap-y-8">
      {isModal && (
        <IdControl
          label={t(EntityFieldsI18nKey.id)}
          placeholder={t(EntityPlaceholdersI18nKey.Id)}
          entity={entity}
          names={names}
          isUniqueNameError={isUniqueNameError}
          onChangeEntity={onChangeEntity}
          isFullWidth={isModal}
        />
      )}
      {providerState?.isLoading ? (
        <div className={controlClassName}>
          <Label label={t(PluginI18nKey.PluginId)} required />
          <div role="status" aria-label={t(BasicI18nKey.Loading)}>
            <Spinner size={18} fullWidth />
          </div>
        </div>
      ) : (
        <Select
          id="plugin-id"
          labelProps={{ label: t(PluginI18nKey.PluginId), required: true }}
          placeholder={t(PluginI18nKey.SelectProvider)}
          options={options}
          value={pluginId}
          className={controlClassName}
          disabled={isReadOnlyAdmin || options.length === 0}
          onChange={onChangePluginId}
        />
      )}
      <Input
        id="plugin-provider-targets"
        labelProps={{ label: t(PluginI18nKey.Targets) }}
        value={selectedProvider?.targets.join(', ') || t(PluginI18nKey.NoMetadata)}
        containerClassName={controlClassName}
        disabled
      />
      {selectedProvider?.description?.trim() && (
        <Input
          id="plugin-provider-description"
          labelProps={{ label: t(PluginI18nKey.Description) }}
          value={selectedProvider.description}
          containerClassName={controlClassName}
          disabled
        />
      )}
    </div>
  );
};

export default PluginCreateProperties;
