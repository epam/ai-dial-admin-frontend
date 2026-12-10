import { useCallback, useEffect, useRef, useState } from 'react';

import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { PolicyJsonError, PolicyJsonResult } from '@/src/models/dial/policy-json';

interface Options<T> {
  /** Names this editor's validity in `SaveValidationContext`, so two editors on one view do not share it. */
  field: string;
  isEnabled: boolean;
  /** Bumped by the view on discard, so the text is rebuilt from the restored state. */
  resetKey: number;
  /** The document of the state as it is now; read when the editor opens and on reset. */
  getText: () => string;
  parse: (text: string) => PolicyJsonResult<T>;
  /** Sets the view's state to what a valid document stands for. */
  onApply: (value: T) => void;
}

/**
 * The text of one JSON editor that edits the state of a view. The text is built when the editor opens and on reset, never
 * on a state change, so typing does not move the cursor. Every edit is parsed; a valid one goes to the state, and any
 * error makes Save unavailable until it is fixed.
 */
export const usePolicyJsonEditor = <T>({ field, isEnabled, resetKey, getText, parse, onApply }: Options<T>) => {
  const { dispatch } = useSaveValidationContext();
  const [text, setText] = useState<string>();
  const [errors, setErrors] = useState<PolicyJsonError[]>([]);
  const latest = useRef({ getText, parse, onApply });
  latest.current = { getText, parse, onApply };

  useEffect(() => {
    setErrors([]);
    setText(isEnabled ? latest.current.getText() : undefined);
  }, [isEnabled, resetKey]);

  useEffect(() => {
    dispatch({ type: ValidationActionType.SetField, field, isValid: errors.length === 0 });
  }, [dispatch, field, errors]);

  useEffect(() => () => dispatch({ type: ValidationActionType.RemoveField, field }), [dispatch, field]);

  const onChangeText = useCallback((next: string) => {
    setText(next);
    const result = latest.current.parse(next);
    setErrors(result.errors);
    if (result.value !== undefined) latest.current.onApply(result.value);
  }, []);

  return { text, errors, onChangeText };
};
