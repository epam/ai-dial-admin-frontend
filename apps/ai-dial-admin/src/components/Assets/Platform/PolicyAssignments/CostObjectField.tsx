'use client';

import { Input } from '@epam/ai-dial-ui-kit';
import { FC } from 'react';

import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { isPolicyPathElementValid } from '@/src/utils/policies/path';

interface Props {
  value: string;
  placeholder?: string;
  isDisabled?: boolean;
  /** Stays quiet about an empty value until the user has typed something, as the create flows do. */
  isEmptyErrorHidden?: boolean;
  containerClassName?: string;
  onChange: (costObject: string) => void;
}

/** The cost object a policy lives under: its folder, so it must be one path element. */
const CostObjectField: FC<Props> = ({
  value,
  placeholder,
  isDisabled,
  isEmptyErrorHidden = false,
  containerClassName,
  onChange,
}) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const isInvalid = !isPolicyPathElementValid(value) && !(isEmptyErrorHidden && !value);

  return (
    <Input
      id="costObject"
      labelProps={{ label: t(PolicyAssignmentsI18nKey.CostObject), required: true }}
      containerClassName={containerClassName}
      placeholder={placeholder}
      value={value}
      disabled={isReadOnlyAdmin || isDisabled}
      invalid={isInvalid}
      error={isInvalid ? t(PolicyAssignmentsI18nKey.InvalidPathElement) : undefined}
      onChange={(next) => onChange(next ?? '')}
    />
  );
};

export default CostObjectField;
