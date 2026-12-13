import { isPluginUrl } from '@/src/components/BaseControls/BaseUrlControl/utils';
import { useCustomTranslatorValidation } from '@/src/components/BaseControls/InterfacesField/use-custom-translator-validation';
import { INTERCEPTOR_INTERFACE_TYPES } from '@/src/constants/deployment-interfaces';
import { DeploymentInterfaceType, InterfaceMode } from '@/src/models/dial/interfaces';
import { DialInterceptorResource } from '@/src/models/dial/resource';

export const useInterceptorInterfaceValidation = ({ interfaces, baseUrl }: DialInterceptorResource) => {
  const translatorInterfaces = Object.fromEntries(
    Object.entries(interfaces ?? {}).filter(([type]) =>
      [DeploymentInterfaceType.OpenAIChatCompletions, DeploymentInterfaceType.OpenAIResponses].includes(
        type as DeploymentInterfaceType,
      ),
    ),
  );
  const hasInvalidTranslatorUrl = useCustomTranslatorValidation(translatorInterfaces);
  const hasPluginOverrideConflict = Object.entries(interfaces ?? {}).some(
    ([type, value]) =>
      INTERCEPTOR_INTERFACE_TYPES.includes(type as DeploymentInterfaceType) &&
      (value.mode ?? InterfaceMode.Passthrough) === InterfaceMode.Passthrough &&
      isPluginUrl(value.base_url || baseUrl) &&
      Object.keys(value.overridePaths ?? {}).length > 0,
  );
  return { hasInvalidTranslatorUrl, hasPluginOverrideConflict };
};
