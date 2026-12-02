'use client';

import { FC, useCallback, useEffect, useState } from 'react';

import {
  GhostIconButton,
  Input,
  NumberInput,
  PasswordInput,
  Tooltip,
  SelectOption,
  Select,
} from '@epam/ai-dial-ui-kit';
import { IconChevronDown, IconChevronRight } from '@tabler/icons-react';
import classNames from 'classnames';

import EndpointControl from '@/src/components/BaseControls/Endpoint/Endpoint';
import InterfacesField from '@/src/components/BaseControls/InterfacesField/InterfacesField';
import ExtraDataField from '@/src/components/UpstreamEndpoints/ExtraData/ExtraDataField';
import { MODEL_INTERFACE_TYPES } from '@/src/constants/deployment-interfaces';
import {
  EntityFieldsI18nKey,
  EntityPlaceholdersI18nKey,
  ErrorI18nKey,
  UpstreamEndpointsI18nKey,
} from '@/src/constants/i18n';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { BASE_BUTTON_ICON_PROPS, LABELLED_FIELD_TOP_OFFSET } from '@/src/constants/main-layout';
import { useIsTabletScreen } from '@/src/hooks/use-is-tablet-screen';
import { useI18n } from '@/src/locales/client';
import { InterfaceFieldVariant } from '@/src/models/dial/interfaces';
import {
  DialEndpointExtraData,
  DialModelEndpoint,
  DialUpstreamInterface,
  UpstreamAuthType,
} from '@/src/models/dial/model';
import { ApplicationRoute } from '@/src/types/routes';
import { createUpstreamAuth, isValidUpstreamHeaderName, normalizeUpstreamAuth } from '@/src/utils/models/upstream-auth';
import { isDangerEndpoint } from '@/src/utils/validation/url-error';
import WarningIcon from '@/src/components/Common/WarningIcon/WarningIcon';
import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';

interface Props {
  index: number;
  disabled?: boolean;
  endpoint: DialModelEndpoint;
  isKeyOptional?: boolean;
  required?: boolean;
  view?: ApplicationRoute;
  withResponses?: boolean;
  isAuthTypeSupported?: boolean;
  isAuthKeyRequired?: boolean;
  updateEndpoint: (endpoint: DialModelEndpoint) => void;
  removeEndpoint: (index: number) => void;
}

const Endpoint: FC<Props> = ({
  disabled,
  index,
  endpoint,
  isKeyOptional,
  required,
  view,
  withResponses,
  isAuthTypeSupported,
  isAuthKeyRequired,
  updateEndpoint,
  removeEndpoint,
}) => {
  const t = useI18n();
  const { dispatch } = useSaveValidationContext();
  const isModelView = view === ApplicationRoute.Models || view === ApplicationRoute.PlatformModels;
  const isInterfacesHidden =
    view === ApplicationRoute.Models || view === ApplicationRoute.Routes || view === ApplicationRoute.PlatformRoutes;
  const isIdRequiredForResponses = !endpoint.id && (withResponses ? !!endpoint.responsesEndpoint : !!endpoint.endpoint);
  const isIncludeWss =
    view === ApplicationRoute.Routes ||
    view === ApplicationRoute.PlatformRoutes ||
    view === ApplicationRoute.AssetsApplications ||
    view === ApplicationRoute.Applications ||
    view === ApplicationRoute.ApplicationRunners ||
    view === ApplicationRoute.PlatformAppRunners;
  const idValidationField = `upstream-id-${index}`;
  const keyValidationField = `upstream-key-${index}`;
  const interfacesValidationField = `upstream-interfaces-${index}`;
  const isInterfacesValid =
    !!endpoint.baseUrl ||
    Object.values(endpoint.interfaces ?? {}).every((upstreamInterface) => !!upstreamInterface.endpoint);
  const isKeyRequired = isAuthTypeSupported ? !!isAuthKeyRequired : !isKeyOptional;
  const authType = normalizeUpstreamAuth(endpoint.authType);
  const isCustomHeader = isAuthTypeSupported && authType.type === UpstreamAuthType.CUSTOM_HEADER;
  const isHeaderNameInvalid = isCustomHeader && !isValidUpstreamHeaderName(authType.headerName);
  const headerNameValidationField = `upstream-header-name-${index}`;
  const authTypeOptions: SelectOption[] = [
    { value: UpstreamAuthType.API_KEY, label: t(UpstreamEndpointsI18nKey.ApiKey) },
    { value: UpstreamAuthType.BEARER, label: t(UpstreamEndpointsI18nKey.Bearer) },
    { value: UpstreamAuthType.CUSTOM_HEADER, label: t(UpstreamEndpointsI18nKey.CustomHeader) },
  ];
  const [isExpanded, setIsExpanded] = useState(false);
  const [endpointWarning, setEndpointWarning] = useState('');
  const [responsesEndpointWarning, setResponsesEndpointWarning] = useState('');
  const isTablet = useIsTabletScreen();

  const onChangeEndPointUrl = useCallback(
    (url?: string) => {
      updateEndpoint({ ...endpoint, endpoint: url });
      setEndpointWarning(!url ? '' : isDangerEndpoint(url) ? t(ErrorI18nKey.WarningEndpoint) : '');
    },
    [endpoint, updateEndpoint, t],
  );

  const onChangeBaseUrl = useCallback(
    (baseUrl?: string) => {
      updateEndpoint({ ...endpoint, baseUrl });
    },
    [endpoint, updateEndpoint],
  );

  const onChangeResponses = useCallback(
    (url?: string) => {
      updateEndpoint({ ...endpoint, responsesEndpoint: url });
      setResponsesEndpointWarning(!url ? '' : isDangerEndpoint(url) ? t(ErrorI18nKey.WarningEndpoint) : '');
    },
    [endpoint, updateEndpoint, t],
  );

  const onRemove = useCallback(() => {
    setEndpointWarning('');
    setResponsesEndpointWarning('');
    removeEndpoint(index);
  }, [index, removeEndpoint]);

  useEffect(() => {
    if (!isModelView) {
      return;
    }
    dispatch({ type: ValidationActionType.SetField, field: idValidationField, isValid: !isIdRequiredForResponses });

    return () => {
      dispatch({ type: ValidationActionType.RemoveField, field: idValidationField });
    };
  }, [dispatch, idValidationField, isModelView, isIdRequiredForResponses]);

  useEffect(() => {
    if (isInterfacesHidden) {
      return;
    }

    dispatch({ type: ValidationActionType.SetField, field: interfacesValidationField, isValid: isInterfacesValid });

    return () => {
      dispatch({ type: ValidationActionType.RemoveField, field: interfacesValidationField });
    };
  }, [dispatch, interfacesValidationField, isInterfacesHidden, isInterfacesValid]);

  useEffect(() => {
    if (!isAuthTypeSupported) {
      return;
    }

    dispatch({
      type: ValidationActionType.SetField,
      field: keyValidationField,
      isValid: !isAuthKeyRequired || !!endpoint.key,
    });

    return () => {
      dispatch({ type: ValidationActionType.RemoveField, field: keyValidationField });
    };
  }, [dispatch, endpoint.key, isAuthTypeSupported, isAuthKeyRequired, keyValidationField]);

  useEffect(() => {
    if (!isAuthTypeSupported) {
      return;
    }

    dispatch({ type: ValidationActionType.SetField, field: headerNameValidationField, isValid: !isHeaderNameInvalid });

    return () => {
      dispatch({ type: ValidationActionType.RemoveField, field: headerNameValidationField });
    };
  }, [dispatch, headerNameValidationField, isAuthTypeSupported, isHeaderNameInvalid]);

  const onChangeAuthType = useCallback(
    (type: string) => {
      updateEndpoint({ ...endpoint, authType: createUpstreamAuth(type as UpstreamAuthType) });
    },
    [endpoint, updateEndpoint],
  );

  const onChangeHeaderName = useCallback(
    (headerName?: string) => {
      updateEndpoint({ ...endpoint, authType: createUpstreamAuth(UpstreamAuthType.CUSTOM_HEADER, headerName) });
    },
    [endpoint, updateEndpoint],
  );

  const headerNameInput = isCustomHeader && (
    <Input
      disabled={disabled}
      id={`auth-header-name-${index}`}
      value={authType.headerName}
      placeholder={t(EntityPlaceholdersI18nKey.UpstreamAuthHeaderName)}
      labelProps={{ label: t(UpstreamEndpointsI18nKey.HeaderName), required: true }}
      containerClassName="w-full"
      error={isHeaderNameInvalid ? t(ErrorI18nKey.InvalidHeaderName) : undefined}
      invalid={isHeaderNameInvalid}
      onChange={onChangeHeaderName}
    />
  );

  const onChangeExtraData = useCallback(
    (extraData: DialEndpointExtraData | undefined | null) => {
      updateEndpoint({ ...endpoint, extraData });
    },
    [endpoint, updateEndpoint],
  );

  const onChangeSecretExtraData = useCallback(
    (secretExtraData: DialEndpointExtraData | undefined | null) => {
      updateEndpoint({ ...endpoint, secretExtraData });
    },
    [endpoint, updateEndpoint],
  );

  const toggleExpand = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  return (
    <div className="flex gap-4 items-center w-full lg:gap-2 lg:rounded lg:border lg:border-secondary lg:bg-layer-raised lg:p-4">
      {/* Desktop toggle — left of content, mirrors delete button positioning */}
      {!isTablet && (
        <div className="shrink-0 self-start">
          <GhostIconButton
            className={LABELLED_FIELD_TOP_OFFSET}
            icon={
              isExpanded ? (
                <IconChevronDown className="text-primary" {...BASE_BUTTON_ICON_PROPS} aria-hidden />
              ) : (
                <IconChevronRight className="text-primary" {...BASE_BUTTON_ICON_PROPS} aria-hidden />
              )
            }
            aria-label={`${t(UpstreamEndpointsI18nKey.Upstream)} ${index + 1}`}
            aria-expanded={isExpanded}
            onClick={toggleExpand}
          />
        </div>
      )}

      <div className="flex flex-1 min-w-0 flex-col gap-3 rounded border border-secondary p-3 lg:border-none lg:p-0">
        {isTablet && (
          <div className="flex flex-col justify-center">
            {/* The heading holds the toggle: a static element with a click handler is out of keyboard reach. */}
            <h3 className="dial-small-text">
              <button
                type="button"
                className="flex items-center text-left cursor-pointer"
                aria-expanded={isExpanded}
                onClick={toggleExpand}
              >
                {!isExpanded ? (
                  <IconChevronRight className="text-primary" {...BASE_BUTTON_ICON_PROPS} aria-hidden />
                ) : (
                  <IconChevronDown className="text-primary" {...BASE_BUTTON_ICON_PROPS} aria-hidden />
                )}
                {t(UpstreamEndpointsI18nKey.Upstream)} {index + 1}
              </button>
            </h3>
            {!isExpanded && (
              <Tooltip tooltip={endpoint.endpoint || '—'}>
                <p className="max-w-[220px] truncate dial-tiny-text text-secondary mt-3">{endpoint.endpoint || '—'}</p>
              </Tooltip>
            )}
          </div>
        )}

        {/* Row 1: always visible on desktop; hidden when tablet is collapsed */}
        <div
          className={classNames(
            'flex flex-col mt-4 gap-y-4 lg:flex-row lg:gap-x-2 lg:mt-0',
            isTablet && !isExpanded && 'hidden',
          )}
        >
          {isModelView && (
            <Input
              disabled={disabled}
              id={`upstream-id-${index}`}
              value={endpoint.id}
              placeholder={t(EntityPlaceholdersI18nKey.UpstreamId)}
              labelProps={{ label: t(UpstreamEndpointsI18nKey.Id), required: !!endpoint.responsesEndpoint }}
              containerClassName={isTablet ? 'w-full' : 'w-[200px] shrink-0'}
              onChange={(id?: string) => updateEndpoint({ ...endpoint, id })}
              error={isIdRequiredForResponses ? t(ErrorI18nKey.RequiredField) : undefined}
              invalid={isIdRequiredForResponses}
            />
          )}

          <div className="w-full lg:flex-1">
            <EndpointControl
              disabled={disabled}
              id={`upstreamEndpoints-${index}`}
              endpoint={endpoint.endpoint}
              isFullWidth
              placeholder={
                !withResponses
                  ? t(EntityPlaceholdersI18nKey.UpstreamEndpoint)
                  : t(EntityPlaceholdersI18nKey.UpstreamEndpointWithResponses)
              }
              label={
                !withResponses
                  ? t(UpstreamEndpointsI18nKey.Endpoints)
                  : t(UpstreamEndpointsI18nKey.EndpointsWithResponses)
              }
              onChange={onChangeEndPointUrl}
              iconAfter={<WarningIcon warningText={endpointWarning} />}
              required={required}
              isIncludeWss={isIncludeWss}
            />
          </div>

          {withResponses && (
            <div className="w-full lg:flex-1">
              <EndpointControl
                disabled={disabled}
                id={`responses-${index}`}
                endpoint={endpoint.responsesEndpoint}
                isFullWidth
                placeholder={t(EntityPlaceholdersI18nKey.ResponsesEndpoint)}
                label={t(EntityFieldsI18nKey.responsesEndpoint)}
                onChange={onChangeResponses}
                iconAfter={<WarningIcon warningText={responsesEndpointWarning} />}
                required={required}
              />
            </div>
          )}

          {isTablet && (
            <>
              <EndpointControl
                disabled={disabled}
                id={`upstream-base-url-${index}`}
                endpoint={endpoint.baseUrl}
                isFullWidth
                placeholder={t(EntityPlaceholdersI18nKey.Endpoint)}
                label={t(EntityFieldsI18nKey.baseUrl)}
                onChange={onChangeBaseUrl}
              />
              {isAuthTypeSupported && (
                <Select
                  disabled={disabled}
                  id={`auth-type-${index}`}
                  fieldClassName="w-full"
                  className="w-full"
                  labelProps={{ label: t(UpstreamEndpointsI18nKey.AuthenticationType) }}
                  value={authType.type}
                  options={authTypeOptions}
                  onChange={(type) => onChangeAuthType(type as string)}
                />
              )}
              {headerNameInput}
              <PasswordInput
                disabled={disabled}
                id={`key-${index}`}
                value={endpoint.key}
                placeholder={t(EntityPlaceholdersI18nKey.UpstreamKey)}
                labelProps={{ label: t(UpstreamEndpointsI18nKey.Key), required: isKeyRequired }}
                required={isKeyRequired}
                error={isAuthKeyRequired && !endpoint.key ? t(ErrorI18nKey.RequiredField) : undefined}
                invalid={isAuthKeyRequired && !endpoint.key}
                onChange={(key?: string) => updateEndpoint({ ...endpoint, key })}
              />
            </>
          )}

          <NumberInput
            id={`weight-${index}`}
            disabled={disabled}
            value={endpoint.weight}
            labelProps={{ label: t(EntityFieldsI18nKey.weight) }}
            containerClassName={isTablet ? 'w-full' : 'w-[120px] shrink-0'}
            placeholder={t(EntityPlaceholdersI18nKey.Weight)}
            onChange={(weight?: number | string) => updateEndpoint({ ...endpoint, weight })}
          />

          <NumberInput
            id={`tier-${index}`}
            disabled={disabled}
            min={0}
            value={endpoint.tier}
            labelProps={{ label: t(EntityFieldsI18nKey.tier) }}
            containerClassName={isTablet ? 'w-full' : 'w-[120px] shrink-0'}
            placeholder={t(EntityPlaceholdersI18nKey.Tier)}
            onChange={(tier?: number | string) => updateEndpoint({ ...endpoint, tier })}
          />

          {isTablet && (
            <>
              <ExtraDataField
                label={isTablet ? t(EntityFieldsI18nKey.extraData) : ''}
                value={endpoint.extraData}
                disabled={disabled}
                containerClassName="w-full"
                onChange={onChangeExtraData}
              />
              <ExtraDataField
                label={isTablet ? t(EntityFieldsI18nKey.secretExtraData) : ''}
                value={endpoint.secretExtraData}
                disabled={disabled}
                isSecret
                containerClassName="w-full"
                onChange={onChangeSecretExtraData}
              />
              {!isInterfacesHidden && (
                <InterfacesField<DialUpstreamInterface>
                  interfaces={endpoint.interfaces}
                  onChangeInterfaces={(interfaces) => updateEndpoint({ ...endpoint, interfaces })}
                  allowedTypes={MODEL_INTERFACE_TYPES}
                  variant={InterfaceFieldVariant.Endpoint}
                  upstreamBaseUrl={endpoint.baseUrl}
                  disabled={disabled}
                />
              )}
            </>
          )}
        </div>

        {/* Desktop expanded rows: row 2 (key full-width), row 3 (extraData + secretExtraData 50/50) */}
        {!isTablet && isExpanded && (
          <>
            <div className="flex flex-row gap-x-2 w-full">
              <div className={classNames('min-w-0', isAuthTypeSupported ? 'w-full' : 'flex-1')}>
                <EndpointControl
                  disabled={disabled}
                  id={`upstream-base-url-${index}`}
                  endpoint={endpoint.baseUrl}
                  isFullWidth
                  placeholder={t(EntityPlaceholdersI18nKey.Endpoint)}
                  label={t(EntityFieldsI18nKey.baseUrl)}
                  onChange={onChangeBaseUrl}
                />
              </div>
              {!isAuthTypeSupported && (
                <div className="flex-1 min-w-0">
                  <PasswordInput
                    disabled={disabled}
                    id={`key-${index}`}
                    value={endpoint.key}
                    placeholder={t(EntityPlaceholdersI18nKey.UpstreamKey)}
                    labelProps={{ label: t(UpstreamEndpointsI18nKey.Key), required: isKeyRequired }}
                    required={isKeyRequired}
                    error={isAuthKeyRequired && !endpoint.key ? t(ErrorI18nKey.RequiredField) : undefined}
                    invalid={isAuthKeyRequired && !endpoint.key}
                    containerClassName="w-full"
                    onChange={(key?: string) => updateEndpoint({ ...endpoint, key })}
                  />
                </div>
              )}
            </div>
            {isAuthTypeSupported && (
              <div className="flex flex-row gap-x-2 w-full">
                <div className="flex-1 min-w-0">
                  <Select
                    disabled={disabled}
                    id={`auth-type-${index}`}
                    fieldClassName="w-full"
                    className="w-full"
                    labelProps={{ label: t(UpstreamEndpointsI18nKey.AuthenticationType) }}
                    value={authType.type}
                    options={authTypeOptions}
                    onChange={(type) => onChangeAuthType(type as string)}
                  />
                </div>
                {headerNameInput && <div className="flex-1 min-w-0">{headerNameInput}</div>}
                <div className="flex-1 min-w-0">
                  <PasswordInput
                    disabled={disabled}
                    id={`key-${index}`}
                    value={endpoint.key}
                    placeholder={t(EntityPlaceholdersI18nKey.UpstreamKey)}
                    labelProps={{ label: t(UpstreamEndpointsI18nKey.Key), required: isKeyRequired }}
                    required={isKeyRequired}
                    error={isAuthKeyRequired && !endpoint.key ? t(ErrorI18nKey.RequiredField) : undefined}
                    invalid={isAuthKeyRequired && !endpoint.key}
                    containerClassName="w-full"
                    onChange={(key?: string) => updateEndpoint({ ...endpoint, key })}
                  />
                </div>
              </div>
            )}
            <div className="flex flex-row gap-x-2 w-full">
              <ExtraDataField
                label={t(EntityFieldsI18nKey.extraData)}
                value={endpoint.extraData}
                disabled={disabled}
                containerClassName="flex-1 min-w-0"
                onChange={onChangeExtraData}
              />
              <ExtraDataField
                label={t(EntityFieldsI18nKey.secretExtraData)}
                value={endpoint.secretExtraData}
                disabled={disabled}
                isSecret
                containerClassName="flex-1 min-w-0"
                onChange={onChangeSecretExtraData}
              />
            </div>
            {!isInterfacesHidden && (
              <div className="mt-2 w-full">
                <InterfacesField<DialUpstreamInterface>
                  interfaces={endpoint.interfaces}
                  onChangeInterfaces={(interfaces) => updateEndpoint({ ...endpoint, interfaces })}
                  allowedTypes={MODEL_INTERFACE_TYPES}
                  variant={InterfaceFieldVariant.Endpoint}
                  upstreamBaseUrl={endpoint.baseUrl}
                  disabled={disabled}
                  className="w-full"
                />
              </div>
            )}
          </>
        )}
      </div>
      {!disabled && (
        <div className="w-[40px] shrink-0 self-start">
          <RemoveButton
            onClick={onRemove}
            className={!isTablet ? LABELLED_FIELD_TOP_OFFSET : 'mt-0'}
            aria-label="remove"
          />
        </div>
      )}
    </div>
  );
};

export default Endpoint;
