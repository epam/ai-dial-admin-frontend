'use client';

import { getPackages } from '@/src/app/[lang]/platform-inference-packages/actions';
import { createFolderContext } from '@/src/context/assets/AssetsFolderContext';
import { PlatformAssetListItem } from '@/src/models/dial/asset-list-item';

export const { Provider: PackagesFolderProvider, useFolderContext: usePackagesFolder } =
  createFolderContext<PlatformAssetListItem>(getPackages, 'usePackagesFolder');
