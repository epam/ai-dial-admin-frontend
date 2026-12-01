'use client';

import { FC, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ElementSize, JsonSchema, Select } from '@epam/ai-dial-ui-kit';
import { isEqual } from 'lodash';

import SchemaUiRenderer from '@/src/components/Common/SchemaUIRenderer/SchemaUIRenderer';
import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import { canRenderSettingsForm } from '@/src/components/Assets/Platform/Plugins/settings-utils';
import { ButtonsI18nKey, CompareI18nKey, EntitiesI18nKey, PluginI18nKey } from '@/src/constants/i18n';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';

interface Props {
  value: Record<string, unknown>;
  schema?: Record<string, unknown>;
  jsonText: string;
  isJsonValid: boolean;
  onChangeText: (text: string) => void;
  onChangeValue: (value: Record<string, unknown>) => void;
  readonly?: boolean;
}

enum SettingsView {
  Json = 'json',
  Form = 'form',
}

const Settings: FC<Props> = ({ value, schema, jsonText, isJsonValid, onChangeText, onChangeValue, readonly }) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const isReadonly = readonly || isReadOnlyAdmin;
  const viewId = useId();
  const [view, setView] = useState(SettingsView.Json);
  const [formKey, setFormKey] = useState(0);
  const lastValue = useRef(value);
  const isSupported = schema != null && canRenderSettingsForm(schema, value);
  const canUseForm = isSupported && isJsonValid;
  const activeView = view === SettingsView.Form && canUseForm ? SettingsView.Form : SettingsView.Json;
  const formSchema = useMemo(() => (schema ? ({ ...schema, isRoot: true } as JsonSchema) : undefined), [schema]);
  const properties = schema?.properties as Record<string, unknown> | undefined;
  const formValue = useMemo(
    () => Object.fromEntries(Object.entries(value).filter(([name]) => Object.hasOwn(properties ?? {}, name))),
    [properties, value],
  );

  useEffect(() => {
    if (!isEqual(value, lastValue.current)) {
      lastValue.current = value;
      setFormKey((key) => key + 1);
    }
  }, [value]);

  useEffect(() => {
    if (!canUseForm) setView(SettingsView.Json);
  }, [canUseForm]);

  const onFormChange = (next: Record<string, unknown>) => {
    if (isReadonly) return;
    const formChanges = Object.fromEntries(
      Object.entries(next)
        .filter(([name]) => Object.hasOwn(properties ?? {}, name))
        .map(([name, fieldValue]) => {
          const property = properties?.[name] as Record<string, unknown> | undefined;
          return [name, fieldValue === undefined && property?.type === 'string' && !property.enum ? '' : fieldValue];
        })
        .filter(([, fieldValue]) => fieldValue !== undefined),
    );
    const retained = { ...value };
    Object.keys(properties ?? {}).forEach((name) => {
      if (!Object.hasOwn(formChanges, name)) delete retained[name];
    });
    const merged = { ...retained, ...formChanges };
    lastValue.current = merged;
    onChangeValue(merged);
  };

  const required = Array.isArray(schema?.required) ? schema.required : [];
  const optionalFields = Object.keys(formValue).filter((name) => !required.includes(name));
  const onRemoveField = (name: string) => {
    if (isReadonly) return;
    const next = { ...value };
    delete next[name];
    lastValue.current = next;
    setFormKey((key) => key + 1);
    onChangeValue(next);
  };

  let caption: string | undefined;
  if (!schema) caption = t(PluginI18nKey.NoSchema);
  else if (!isSupported) caption = t(PluginI18nKey.UnsupportedSchema);
  else if (!isJsonValid) caption = t(PluginI18nKey.InvalidSettings);

  return (
    <div className="flex flex-col size-full gap-2">
      <div className="flex flex-row justify-between">
        <Select
          id={viewId}
          ariaLabel={t(CompareI18nKey.View)}
          prefix={`${t(CompareI18nKey.View)}: `}
          size={ElementSize.Small}
          className="w-auto"
          options={[
            { value: SettingsView.Json, label: t(PluginI18nKey.JSONEditor) },
            { value: SettingsView.Form, label: t(EntitiesI18nKey.Form), disabled: !canUseForm },
          ]}
          value={activeView}
          onChange={(next) => {
            if (next === SettingsView.Json || (next === SettingsView.Form && canUseForm)) setView(next);
          }}
        />
        {caption && (
          <p className="text-secondary dial-small-text" role="status">
            {caption}
          </p>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        {activeView === SettingsView.Form && formSchema ? (
          <div className="p-4 bg-control-neutral">
            <SchemaUiRenderer
              key={`${JSON.stringify(schema)}-${formKey}`}
              schema={formSchema}
              data={formValue}
              onChangeConfiguration={onFormChange}
              disabled={isReadonly}
            />
            {!isReadonly &&
              optionalFields.map((name) => (
                <RemoveButton
                  key={name}
                  label={`${t(ButtonsI18nKey.Remove)} ${name}`}
                  onClick={() => onRemoveField(name)}
                />
              ))}
          </div>
        ) : (
          <EntityJsonEditor entity={value} text={jsonText} onChangeText={onChangeText} readonly={readonly} />
        )}
      </div>
    </div>
  );
};

export default Settings;
