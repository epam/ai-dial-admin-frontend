'use client';

import { Fragment, useCallback, useMemo, useState } from 'react';

import { GhostButton, Label, Tooltip, Select } from '@epam/ai-dial-ui-kit';
import { IconInfoCircle, IconPlus } from '@tabler/icons-react';
import classNames from 'classnames';

import { ButtonsI18nKey, InterfacesI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS, STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { DeploymentInterfaceType, InterfaceFieldVariant } from '@/src/models/dial/interfaces';
import { DialUpstreamInterface } from '@/src/models/dial/model';
import type { PluginTarget } from '@/src/models/dial/plugin-provider';
import type { PluginOptions } from '@/src/server/config-entities/read-plugin-options';
import type { ResourceInfo } from '@/src/server/core/asset-metadata';
import { ApplicationRoute } from '@/src/types/routes';
import InterfaceEndpointRow from './InterfaceEndpointRow';
import InterfaceRow from './InterfaceRow';
import { BaseUrlInterfaceValue } from './models';

type InterfaceValue = BaseUrlInterfaceValue | DialUpstreamInterface;

interface Props<V extends InterfaceValue> {
  interfaces?: Record<string, V>;
  onChangeInterfaces: (interfaces: Record<string, V>) => void;
  allowedTypes: DeploymentInterfaceType[];
  variant?: InterfaceFieldVariant;
  isAsset?: boolean;
  disabled?: boolean;
  className?: string;
  view?: ApplicationRoute;
  // Available platform Translator assets for the translator-mode picker — isAsset surfaces only.
  // Metadata-only (list, not content) — the picker only needs each translator's name.
  translators?: ResourceInfo[];
  isPluginEnabled?: boolean;
  plugins?: PluginOptions;
  pluginTarget?: PluginTarget;
  // The entity-level base URL an interface's empty base_url falls back to; passed through to each
  // row, which makes its own value optional. Absent on surfaces with no such field.
  entityBaseUrl?: string;
  // The parent upstream Base URL an endpoint-variant interface falls back to when its endpoint is empty.
  upstreamBaseUrl?: string;
  // Offers only Passthrough on every row, for an entity that cannot serve an interface through a translator
  // (a router in decision mode).
  isTranslatorDisabled?: boolean;
}

export const getInterfaceTypeLabel = (t: ReturnType<typeof useI18n>, type: DeploymentInterfaceType): string => {
  switch (type) {
    case DeploymentInterfaceType.OpenAIChatCompletions:
      return t(InterfacesI18nKey.OpenAIChatCompletions);
    case DeploymentInterfaceType.OpenAIResponses:
      return t(InterfacesI18nKey.OpenAIResponses);
    case DeploymentInterfaceType.AnthropicMessages:
      return t(InterfacesI18nKey.AnthropicMessages);
    case DeploymentInterfaceType.OpenAIEmbeddings:
      return t(InterfacesI18nKey.OpenAIEmbeddings);
  }
};

const InterfacesField = <V extends InterfaceValue>({
  interfaces: interfacesProp,
  onChangeInterfaces,
  allowedTypes,
  variant = InterfaceFieldVariant.BaseUrl,
  isAsset,
  disabled,
  className,
  translators,
  isPluginEnabled,
  plugins,
  pluginTarget,
  entityBaseUrl,
  upstreamBaseUrl,
  isTranslatorDisabled,
  view,
}: Props<V>) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const isReadonly = disabled || isReadOnlyAdmin;
  const isEndpointVariant = variant === InterfaceFieldVariant.Endpoint;
  const baseUrlKey = isAsset ? 'base_url' : 'baseUrl';
  const defaultHeadersKey = 'defaultHeaders';

  const [isSelectingType, setIsSelectingType] = useState(false);

  const interfaces = useMemo(() => interfacesProp || {}, [interfacesProp]);
  const usedTypes = Object.keys(interfaces) as DeploymentInterfaceType[];
  const availableTypes = allowedTypes.filter((type) => !usedTypes.includes(type));

  // undefined, not '': an untouched row must persist as an entry with no base_url/endpoint field (Core
  // reads an empty string as a present, broken URL).
  const createEmptyValue = useCallback(
    (): V => (isEndpointVariant ? { endpoint: undefined } : { [baseUrlKey]: undefined }) as unknown as V,
    [isEndpointVariant, baseUrlKey],
  );

  const onAddType = useCallback(
    (type: DeploymentInterfaceType) => {
      onChangeInterfaces({ ...interfaces, [type]: createEmptyValue() });
      setIsSelectingType(false);
    },
    [interfaces, createEmptyValue, onChangeInterfaces],
  );

  const onAddClick = useCallback(() => {
    if (allowedTypes.length === 1) {
      onAddType(allowedTypes[0]);
    } else {
      setIsSelectingType(true);
    }
  }, [allowedTypes, onAddType]);

  const onChangeValue = useCallback(
    (type: string, value: V) => {
      onChangeInterfaces({ ...interfaces, [type]: value });
    },
    [interfaces, onChangeInterfaces],
  );

  const onDeleteType = useCallback(
    (type: string) => {
      const updated = { ...interfaces };
      delete updated[type];
      onChangeInterfaces(updated);
    },
    [interfaces, onChangeInterfaces],
  );

  const showAddButton = availableTypes.length > 0 && !isSelectingType;

  return (
    <div className={classNames('flex flex-col gap-y-2')}>
      <div className="flex items-center gap-x-2">
        <Label label={t(InterfacesI18nKey.Interfaces)} />
        <Tooltip
          tooltip={
            <div className="flex flex-col gap-1">
              <div>{isEndpointVariant ? t(InterfacesI18nKey.InfoEndpoint) : t(InterfacesI18nKey.InfoBaseUrl)}</div>
            </div>
          }
        >
          <IconInfoCircle {...BASE_BUTTON_ICON_PROPS} className="text-secondary" />
        </Tooltip>
      </div>

      <div
        className={classNames(
          'flex flex-col gap-y-2 rounded border border-secondary p-4',
          className ?? STANDARD_CONTROL_WIDTH,
        )}
      >
        {usedTypes.map((type, index) => (
          <Fragment key={type}>
            {index > 0 && <hr className="border-t border-tertiary" />}
            {isEndpointVariant ? (
              <InterfaceEndpointRow
                fieldId={`interface-${type}`}
                typeLabel={getInterfaceTypeLabel(t, type)}
                value={(interfaces[type] as DialUpstreamInterface) || {}}
                disabled={isReadonly}
                upstreamBaseUrl={upstreamBaseUrl}
                onChange={(value) => onChangeValue(type, value as V)}
                onDelete={() => onDeleteType(type)}
              />
            ) : (
              <InterfaceRow
                fieldId={`interface-${type}`}
                type={type}
                typeLabel={getInterfaceTypeLabel(t, type)}
                value={(interfaces[type] as BaseUrlInterfaceValue) || {}}
                baseUrlKey={baseUrlKey}
                defaultHeadersKey={defaultHeadersKey}
                disabled={isReadonly}
                onChange={(value) => onChangeValue(type, value as V)}
                onDelete={() => onDeleteType(type)}
                isAsset={isAsset}
                translators={translators}
                isPluginEnabled={isPluginEnabled}
                plugins={plugins}
                pluginTarget={pluginTarget}
                entityBaseUrl={entityBaseUrl}
                isTranslatorDisabled={isTranslatorDisabled}
                view={view}
              />
            )}
          </Fragment>
        ))}

        {!isReadonly && isSelectingType && (
          <Select
            id="interfaceType"
            className="max-w-[300px]"
            placeholder={t(InterfacesI18nKey.SelectType)}
            options={availableTypes.map((type) => ({ value: type, label: getInterfaceTypeLabel(t, type) }))}
            value=""
            onChange={(value) => onAddType(value as DeploymentInterfaceType)}
          />
        )}

        {!isReadonly && showAddButton && (
          <>
            {/* Divided from the last row so it doesn't read as one more of that row's own "Add" buttons. */}
            {usedTypes.length > 0 && <hr className="border-t border-tertiary" />}
            <div className="flex justify-start">
              <GhostButton
                iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} />}
                label={t(ButtonsI18nKey.AddInterface)}
                onClick={onAddClick}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default InterfacesField;
