'use client';

import { isEqual } from 'lodash';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { PluginSettingsDraft } from '@/src/components/Assets/Platform/Plugins/models';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';

export const isSettingsObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const usePluginSettings = (
  value: Record<string, unknown> | undefined,
  onChange: (value: Record<string, unknown>) => void,
): PluginSettingsDraft => {
  const { dispatch } = useSaveValidationContext();
  const currentValue = useMemo(() => (value === undefined ? {} : value), [value]);
  const [text, setText] = useState(() => JSON.stringify(currentValue, null, 2));
  const [isValid, setIsValid] = useState(() => isSettingsObject(currentValue));
  const lastValue = useRef(currentValue);
  const lastProp = useRef(currentValue);

  useEffect(() => {
    if (isEqual(currentValue, lastProp.current)) return;
    lastProp.current = currentValue;
    if (isEqual(currentValue, lastValue.current)) return;
    lastValue.current = currentValue;
    setText(JSON.stringify(currentValue, null, 2));
    setIsValid(isSettingsObject(currentValue));
  }, [currentValue]);

  useEffect(() => {
    dispatch({ type: ValidationActionType.SetField, field: 'pluginSettings', isValid });
    return () => dispatch({ type: ValidationActionType.RemoveField, field: 'pluginSettings' });
  }, [dispatch, isValid]);

  const onChangeText = useCallback(
    (nextText: string) => {
      setText(nextText);
      try {
        const parsed: unknown = JSON.parse(nextText);
        if (!isSettingsObject(parsed)) {
          setIsValid(false);
          return;
        }
        setIsValid(true);
        lastValue.current = parsed;
        onChange(parsed);
      } catch {
        setIsValid(false);
      }
    },
    [onChange],
  );

  const onChangeValue = useCallback(
    (nextValue: Record<string, unknown>) => {
      lastValue.current = nextValue;
      setText(JSON.stringify(nextValue, null, 2));
      setIsValid(true);
      onChange(nextValue);
    },
    [onChange],
  );

  const reset = useCallback((nextValue?: Record<string, unknown>) => {
    const restoredValue = nextValue === undefined ? {} : nextValue;
    lastValue.current = restoredValue;
    setText(JSON.stringify(restoredValue, null, 2));
    setIsValid(isSettingsObject(restoredValue));
  }, []);

  return { text, isValid, hasInvalidDraft: !isValid, onChangeText, onChangeValue, reset };
};
