'use client';

import { FC } from 'react';

import PolicyJsonErrors from '@/src/components/Assets/Platform/PolicyJson/PolicyJsonErrors';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import { usePolicyJsonEditor } from '@/src/hooks/use-policy-json-editor';

interface Props {
  json: ReturnType<typeof usePolicyJsonEditor>;
  /** The editor requires an entity but ignores it while its text is controlled. */
  entity: object;
  isReadonly?: boolean;
  /** Whether "some values are not valid" is told here: once per view, under the record that holds the form's values. */
  isValuesCheckShown?: boolean;
}

/** One record's editor and the reasons its text cannot be saved. */
const JsonRecordPane: FC<Props> = ({ json, entity, isReadonly, isValuesCheckShown }) => {
  if (json.text === undefined) return null;

  return (
    <>
      <div className="min-h-[300px] flex-1">
        <EntityJsonEditor entity={entity} text={json.text} onChangeText={json.onChangeText} readonly={isReadonly} />
      </div>
      <PolicyJsonErrors errors={json.errors} isValuesCheckShown={isValuesCheckShown} />
    </>
  );
};

export default JsonRecordPane;
