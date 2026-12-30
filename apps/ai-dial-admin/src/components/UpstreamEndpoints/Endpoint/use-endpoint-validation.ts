import { useEffect } from 'react';

import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { DialModelEndpoint, UpstreamAuthType } from '@/src/models/dial/model';
import { ApplicationRoute } from '@/src/types/routes';
import { isValidUpstreamHeaderName, normalizeUpstreamAuth } from '@/src/utils/models/upstream-auth';

interface Props {
  index: number;
  endpoint: DialModelEndpoint;
  view?: ApplicationRoute;
  withResponses?: boolean;
  requireId?: boolean;
  isKeyOptional?: boolean;
  isAuthTypeSupported?: boolean;
  isAuthKeyRequired?: boolean;
}

export const useEndpointValidation = ({
  index,
  endpoint,
  view,
  withResponses,
  requireId,
  isKeyOptional,
  isAuthTypeSupported,
  isAuthKeyRequired,
}: Props) => {
  const { dispatch } = useSaveValidationContext();
  const isModelView = view === ApplicationRoute.Models || view === ApplicationRoute.PlatformModels;
  const isInterfacesHidden =
    view === ApplicationRoute.Models || view === ApplicationRoute.Routes || view === ApplicationRoute.PlatformRoutes;
  const isIdRequiredForResponses = !endpoint.id && (withResponses ? !!endpoint.responsesEndpoint : !!endpoint.endpoint);
  const isIdInvalid = isIdRequiredForResponses || (!!requireId && !endpoint.id);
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

  useEffect(() => {
    if (!isModelView) {
      return;
    }
    dispatch({ type: ValidationActionType.SetField, field: idValidationField, isValid: !isIdInvalid });

    return () => {
      dispatch({ type: ValidationActionType.RemoveField, field: idValidationField });
    };
  }, [dispatch, idValidationField, isModelView, isIdInvalid]);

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

  return {
    isModelView,
    isInterfacesHidden,
    isIdInvalid,
    isIncludeWss,
    isKeyRequired,
    authType,
    isCustomHeader,
    isHeaderNameInvalid,
  };
};
