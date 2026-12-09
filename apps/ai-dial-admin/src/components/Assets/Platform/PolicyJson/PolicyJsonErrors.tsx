'use client';

import { ErrorText } from '@epam/ai-dial-ui-kit';
import { FC } from 'react';

import { PolicyJsonI18nKey } from '@/src/constants/i18n';
import { useSaveValidationContext } from '@/src/context/SaveValidationContext';
import { useI18n } from '@/src/locales/client';
import { PolicyJsonError } from '@/src/models/dial/policy-json';
import { POLICY_JSON_ERROR_KEYS } from '@/src/components/Assets/Platform/PolicyJson/constants';

interface Props {
  errors: PolicyJsonError[];
  /** Say "some values are not valid" when the text is well-formed but the form's checks fail. */
  isValuesCheckShown?: boolean;
}

/** Why the document cannot be saved. Malformed JSON is left to the editor's own markers. */
const PolicyJsonErrors: FC<Props> = ({ errors, isValuesCheckShown = true }) => {
  const t = useI18n();
  const { isValid } = useSaveValidationContext();
  const messageKeys = errors.flatMap((error) => POLICY_JSON_ERROR_KEYS[error] ?? []);
  const keys = isValuesCheckShown && !errors.length && !isValid ? [PolicyJsonI18nKey.ValuesInvalid] : messageKeys;

  if (!keys.length) return null;

  return (
    <div className="flex flex-col gap-y-1 mt-2">
      {keys.map((key) => (
        <ErrorText key={key} text={t(key)} />
      ))}
    </div>
  );
};

export default PolicyJsonErrors;
