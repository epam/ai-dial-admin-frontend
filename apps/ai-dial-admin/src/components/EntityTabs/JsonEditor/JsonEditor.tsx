'use client';

import { Dispatch, SetStateAction, useCallback, useEffect, useRef, useState } from 'react';

import { isEqual } from 'lodash';
import type { editor } from 'monaco-editor';

import JsonEditorBase from '@/src/components/Common/JsonEditorBase/JsonEditorBase';
import { JsonEditorOwnedNotification } from '@/src/components/EntityTabs/JsonEditor/models';
import { clearResolvedErrors, mergeWithIgnoredFields } from '@/src/components/EntityTabs/JsonEditor/utils';
import { useNotification } from '@/src/context/NotificationContext';
import {
  useJsonEditorValidation,
  useSaveValidationContext,
  ValidationActionType,
} from '@/src/context/SaveValidationContext';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { JSONEditorError } from '@/src/types/editor';

interface Props<T> {
  entity: T | null;
  setSelectedEntity?: Dispatch<SetStateAction<T>>;
  setIsChanged?: Dispatch<SetStateAction<boolean>>;
  ignoredFields?: (keyof T)[];
  readonly?: boolean;
  options?: editor.IStandaloneEditorConstructionOptions;
  text?: string;
  onChangeText?: (text: string) => void;
  shouldPreserveEditorOnEquivalentEntityChange?: boolean;
}

const isSameJSONEntity = <T extends object>(first: T, second: T | null) => {
  if (second == null) {
    return false;
  }

  const firstJSON = JSON.stringify(first);
  const secondJSON = JSON.stringify(second);

  return firstJSON !== undefined && secondJSON !== undefined && isEqual(JSON.parse(firstJSON), JSON.parse(secondJSON));
};

const EntityJsonEditor = <T extends object>({
  entity,
  setSelectedEntity,
  setIsChanged,
  ignoredFields,
  readonly,
  options,
  text,
  onChangeText,
  shouldPreserveEditorOnEquivalentEntityChange,
}: Props<T>) => {
  const isTextControlled = text !== undefined;
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const { editorId, setJsonErrors, removeEditor } = useJsonEditorValidation();
  const { dispatch, jsonErrorNotifications } = useSaveValidationContext();
  const { removeNotification } = useNotification();
  const [entityModel, setEntityModel] = useState<string>('');
  /** Remount Monaco when `entity` is reset externally (e.g. discard) so the editor reflects the new value. */
  const [editorInstanceKey, setEditorInstanceKey] = useState(0);
  /** Avoid resetting Monaco text when `entity` updates from our own JSON parse — that resets the cursor. */
  const lastEntityFromEditorRef = useRef<T | null>(null);
  const notificationsRef = useRef(jsonErrorNotifications);
  notificationsRef.current = jsonErrorNotifications;

  /**
   * Monaco reports no markers for a disposed model, so an editor that goes away — the JSONata toggle,
   * a content-type switch, a tab change — would otherwise leave its last errors blocking every save,
   * along with the notifications a blocked save raised for them.
   */
  useEffect(
    () => () => {
      removeEditor();

      const ownedNotifications = notificationsRef.current as JsonEditorOwnedNotification[];
      const own = (notification: JsonEditorOwnedNotification) => notification.editorId === editorId;
      const ownNotifications = ownedNotifications.filter(own);

      if (!ownNotifications.length) {
        return;
      }

      ownNotifications.forEach((notification) => removeNotification(notification.id));
      dispatch({
        type: ValidationActionType.SetJsonEditorNotifications,
        errors: ownedNotifications.filter((notification) => !own(notification)),
      });
    },
    [removeEditor, dispatch, editorId, removeNotification],
  );

  useEffect(() => {
    if (isTextControlled) {
      return;
    }
    if (!entity) {
      return;
    }
    if (
      entity === lastEntityFromEditorRef.current ||
      (shouldPreserveEditorOnEquivalentEntityChange && isSameJSONEntity(entity, lastEntityFromEditorRef.current))
    ) {
      return;
    }
    lastEntityFromEditorRef.current = entity;
    setEntityModel(JSON.stringify(entity, null, 4));
    setEditorInstanceKey((key) => key + 1);
  }, [entity, isTextControlled, shouldPreserveEditorOnEquivalentEntityChange]);

  const onChangeJSON = useCallback(
    (updatedConfig?: string) => {
      onChangeText?.(updatedConfig ?? '');
      if (!updatedConfig) {
        return;
      }
      try {
        const parsed = JSON.parse(updatedConfig);
        if (setSelectedEntity) {
          const merged = mergeWithIgnoredFields(entity as T, parsed, ignoredFields);
          lastEntityFromEditorRef.current = merged;
          setSelectedEntity(merged);
        }
      } catch (error) {
        if (error) {
          setIsChanged?.(true);
        }
      }
    },
    [onChangeText, setSelectedEntity, entity, ignoredFields, setIsChanged],
  );

  const onValidateJSON = useCallback(
    (errors?: JSONEditorError[]) => {
      // 768 - validation $schema field. $schema uses in App Runner and it'e not real JSON scheme
      const filteredErrors = errors?.filter((error) => error.code !== '768');
      clearResolvedErrors(jsonErrorNotifications, removeNotification, filteredErrors);
      setJsonErrors?.(filteredErrors ?? []);
    },
    [setJsonErrors, jsonErrorNotifications, removeNotification],
  );

  if (!isTextControlled && !entityModel) {
    return null;
  }

  return (
    <div className="detail-page-json-editor contents">
      <JsonEditorBase
        key={editorInstanceKey}
        value={isTextControlled ? text : entityModel}
        onChange={onChangeJSON}
        onValidateJSON={onValidateJSON}
        options={{
          ...(options ?? {}),
          ...(readonly || isReadOnlyAdmin ? { readOnly: true } : {}),
        }}
      />
    </div>
  );
};

export default EntityJsonEditor;
