'use client';

import { FC } from 'react';
import { JSONSchema7 } from 'json-schema';

import ResourceInfoHeader from '@/src/components/Assets/Resources/ResourceInfoHeader';
import { PluginProvidersState } from '@/src/components/Assets/Platform/Plugins/models';
import SchemaGrid from '@/src/components/Common/SchemaGrid/SchemaGrid';
import { TabsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { DialPluginResource } from '@/src/models/dial/resource';
import PluginCreateProperties from './CreateProperties';
import { Label } from '@epam/ai-dial-ui-kit';

interface Props {
  asset: DialPluginResource;
  providerState: PluginProvidersState;
  onChange: (asset: DialPluginResource) => void;
}

const PluginAssetProperties: FC<Props> = ({ asset, providerState, onChange }) => {
  const t = useI18n();
  const provider = providerState.providers.find((item) => item.id === asset.pluginId);
  const schema = provider?.settingsSchema;

  return (
    <div className="flex flex-col">
      <ResourceInfoHeader entity={asset} />
      <div className="mt-8">
        <PluginCreateProperties
          entity={asset}
          names={[]}
          providerState={providerState}
          onChangeEntity={(entity) => onChange(entity as DialPluginResource)}
          isModal={false}
        />
      </div>
      {schema && (
        <section className="mt-8" aria-label={t(TabsI18nKey.Schema)}>
          <Label label={t(TabsI18nKey.Schema)} />
          <SchemaGrid key={provider?.id} schema={schema as JSONSchema7} onChange={() => {}} isReadonly />
          <pre className="mt-4 whitespace-pre-wrap break-words">{JSON.stringify(schema, null, 2)}</pre>
        </section>
      )}
    </div>
  );
};

export default PluginAssetProperties;
