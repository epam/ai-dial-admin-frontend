'use client';

import { FC } from 'react';

import { DialApplicationScheme } from '@/src/models/dial/application';
import type { ResourceInfo } from '@/src/server/core/asset-metadata';
import type { PluginOptions } from '@/src/server/config-entities/read-plugin-options';
import { ApplicationRoute } from '@/src/types/routes';
import TabbedAssetList from '@/src/components/Assets/TabbedAssetList/TabbedAssetList';

interface Props {
  runners: DialApplicationScheme[];
  translators?: ResourceInfo[];
  plugins?: PluginOptions;
}

const AppsList: FC<Props> = ({ runners, translators, plugins }) => {
  return (
    <TabbedAssetList
      view={ApplicationRoute.AssetsApplications}
      runners={runners}
      translators={translators}
      plugins={plugins}
    />
  );
};

export default AppsList;
