import { useCallback, useMemo, useState } from 'react';

import { BaseUrlInterfaceValue, UseInterfacesFieldProps } from '@/src/components/BaseControls/InterfacesField/models';
import { DeploymentInterfaceType } from '@/src/models/dial/interfaces';
import { DialUpstreamInterface } from '@/src/models/dial/model';

export const useInterfacesField = <V extends BaseUrlInterfaceValue | DialUpstreamInterface>({
  interfaces: interfacesProp,
  onChangeInterfaces,
  allowedTypes,
  isEndpointVariant,
  baseUrlKey,
}: UseInterfacesFieldProps<V>) => {
  const [isSelectingType, setIsSelectingType] = useState(false);
  const interfaces = useMemo(() => interfacesProp || {}, [interfacesProp]);
  const usedTypes = Object.keys(interfaces) as DeploymentInterfaceType[];
  const availableTypes = allowedTypes.filter((type) => !usedTypes.includes(type));

  // An untouched row keeps its entry but omits the URL: Core treats an empty string as a broken URL.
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
    (type: string, value: V) => onChangeInterfaces({ ...interfaces, [type]: value }),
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

  return {
    interfaces,
    usedTypes,
    availableTypes,
    isSelectingType,
    showAddButton: availableTypes.length > 0 && !isSelectingType,
    onAddType,
    onAddClick,
    onChangeValue,
    onDeleteType,
  };
};
