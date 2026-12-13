import { DeploymentInterfaceType, InterfaceMode, TranslatorReference } from '@/src/models/dial/interfaces';
import { DialUpstreamInterface } from '@/src/models/dial/model';
import { ApplicationRoute } from '@/src/types/routes';

// Shape InterfaceRow reads/writes as one object — a superset of DialResourceInterface (snake_case
// `base_url`/`default_headers`) and DialDeploymentInterface (camelCase `baseUrl`/`defaultHeaders`), so
// one component works for both casings via the `baseUrlKey`/`defaultHeadersKey` InterfacesField passes.
export interface BaseUrlInterfaceValue {
  baseUrl?: string;
  base_url?: string;
  mode?: InterfaceMode;
  translator?: TranslatorReference;
  default_headers?: Record<string, string>;
  defaultHeaders?: Record<string, string>;
  defaults?: Record<string, unknown>;
  features?: Record<string, unknown>;
  overridePaths?: Record<string, string>;
}

export interface OverridePathOperation {
  key: string;
  defaultPath: string;
  isIdApplicable: boolean;
}

export type BaseUrlKey = 'baseUrl' | 'base_url';
export type DefaultHeadersKey = 'defaultHeaders' | 'default_headers';

export interface UseInterfacesFieldProps<V extends BaseUrlInterfaceValue | DialUpstreamInterface> {
  interfaces?: Record<string, V>;
  onChangeInterfaces: (interfaces: Record<string, V>) => void;
  allowedTypes: DeploymentInterfaceType[];
  isEndpointVariant: boolean;
  baseUrlKey: BaseUrlKey;
}

export interface UseInterfaceRowProps {
  fieldId: string;
  type: DeploymentInterfaceType;
  value: BaseUrlInterfaceValue;
  baseUrlKey: BaseUrlKey;
  isAsset?: boolean;
  isPluginEnabled?: boolean;
  isTranslatorDisabled?: boolean;
  entityBaseUrl?: string;
  view?: ApplicationRoute;
}
