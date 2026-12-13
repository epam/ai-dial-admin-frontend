import { useEffect } from 'react';

import { isPluginUrl } from '@/src/components/BaseControls/BaseUrlControl/utils';
import { UseInterfaceRowProps } from '@/src/components/BaseControls/InterfacesField/models';
import { InterfacesI18nKey } from '@/src/constants/i18n';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useI18n } from '@/src/locales/client';
import { DeploymentInterfaceType, InterfaceMode } from '@/src/models/dial/interfaces';
import { ApplicationRoute } from '@/src/types/routes';
import { getUrlError } from '@/src/utils/validation/url-error';

export const useInterfaceRow = ({
  fieldId,
  type,
  value,
  baseUrlKey,
  isAsset,
  isPluginEnabled,
  isTranslatorDisabled,
  entityBaseUrl,
  view,
}: UseInterfaceRowProps) => {
  const t = useI18n();
  const { dispatch, resetCounter } = useSaveValidationContext();
  const baseUrl = value[baseUrlKey] || '';
  const effectiveMode = value.mode ?? InterfaceMode.Passthrough;
  const isAnthropicInterceptor =
    view === ApplicationRoute.PlatformInterceptors && type === DeploymentInterfaceType.AnthropicMessages;
  const isSkippedAnthropicTranslator = isAnthropicInterceptor && effectiveMode === InterfaceMode.Translator;
  const isPassthrough = !isAsset || effectiveMode === InterfaceMode.Passthrough;
  const isRequired = !entityBaseUrl;
  const hasPluginOverrideConflict =
    !!isPluginEnabled &&
    isPassthrough &&
    isPluginUrl(baseUrl || entityBaseUrl) &&
    !!Object.keys(value.overridePaths || {}).length;
  const error = isPassthrough && !isPluginEnabled ? getUrlError(baseUrl, t, isRequired) : null;
  const isBaseUrlValid = !error;
  const hasTranslator = !!value.translator;
  const baseUrlValidationField = `${fieldId}-base-url`;
  const translatorValidationField = `${fieldId}-translator`;
  const overridePathsValidationField = `${fieldId}-plugin-override-paths`;

  useEffect(() => {
    dispatch({ type: ValidationActionType.SetField, field: baseUrlValidationField, isValid: isBaseUrlValid });
    dispatch({
      type: ValidationActionType.SetField,
      field: overridePathsValidationField,
      isValid: !hasPluginOverrideConflict,
    });
    dispatch({
      type: ValidationActionType.SetField,
      field: translatorValidationField,
      isValid: isPassthrough || hasTranslator,
    });
  }, [
    baseUrlValidationField,
    dispatch,
    hasTranslator,
    hasPluginOverrideConflict,
    isBaseUrlValid,
    isPassthrough,
    overridePathsValidationField,
    resetCounter,
    translatorValidationField,
  ]);

  useEffect(
    () => () => {
      dispatch({ type: ValidationActionType.RemoveField, field: baseUrlValidationField });
      dispatch({ type: ValidationActionType.RemoveField, field: translatorValidationField });
      dispatch({ type: ValidationActionType.RemoveField, field: overridePathsValidationField });
    },
    [baseUrlValidationField, dispatch, overridePathsValidationField, translatorValidationField],
  );

  const modeOptions = [
    { value: InterfaceMode.Passthrough, label: t(InterfacesI18nKey.ModePassthrough) },
    ...(isTranslatorDisabled && !isSkippedAnthropicTranslator
      ? []
      : [{ value: InterfaceMode.Translator, label: t(InterfacesI18nKey.ModeTranslator) }]),
  ];
  let modeCaption: string | undefined;
  if (isAnthropicInterceptor) {
    modeCaption = t(
      isSkippedAnthropicTranslator
        ? InterfacesI18nKey.SkippedAnthropicTranslator
        : InterfacesI18nKey.InfoAnthropicInterceptor,
    );
  } else if (isTranslatorDisabled) {
    modeCaption = t(InterfacesI18nKey.InfoDecisionMode);
  }

  return {
    baseUrl,
    effectiveMode,
    isPassthrough,
    isRequired,
    hasPluginOverrideConflict,
    error,
    isBaseUrlValid,
    modeOptions,
    modeCaption,
  };
};
