'use client';

import { FC } from 'react';

import TabbedAssetList from '@/src/components/Assets/TabbedAssetList/TabbedAssetList';
import { ApplicationRoute } from '@/src/types/routes';

const InferencePackagesList: FC = () => {
  return <TabbedAssetList view={ApplicationRoute.PlatformInferencePackages} />;
};

export default InferencePackagesList;
