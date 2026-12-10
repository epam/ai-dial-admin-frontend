'use client';

import { FC, useMemo } from 'react';

import DeploymentRowsPicker from '@/src/components/Assets/Platform/InferencePackages/DeploymentRowsPicker';
import { DeploymentRow } from '@/src/components/Assets/Platform/InferencePackages/models';

interface Props {
  names: string[];
  selected: string[];
  isLoading?: boolean;
  onChange: (selected: string[]) => void;
}

/** A model-name list as a picker: each name is both what is stored and what is shown, with no type marker. */
const DeploymentsPicker: FC<Props> = ({ names, selected, isLoading, onChange }) => {
  const rows = useMemo<DeploymentRow[]>(() => names.map((name) => ({ id: name, label: name })), [names]);

  return <DeploymentRowsPicker rows={rows} selected={selected} isLoading={isLoading} onChange={onChange} />;
};

export default DeploymentsPicker;
