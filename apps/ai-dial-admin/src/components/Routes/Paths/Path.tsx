import { FC, useEffect, useMemo, useState } from 'react';

import { Input } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';

import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { EntityPlaceholdersI18nKey, ErrorI18nKey } from '@/src/constants/i18n';
import { LABELLED_FIELD_TOP_OFFSET, STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useI18n } from '@/src/locales/client';
import { isValidRoutePath } from '@/src/utils/validation/path-error';

interface Props {
  index: number;
  label: string;
  path: string;
  required?: boolean;
  disabled?: boolean;
  allPaths?: string[];
  disableValidation?: boolean;
  trackGlobalValidity?: boolean;
  onRemove: (index: number) => void;
  onChangePath: (index: number, value?: string) => void;
}

const Path: FC<Props> = ({
  index,
  path,
  disabled,
  required,
  label,
  allPaths,
  disableValidation,
  trackGlobalValidity = true,
  onRemove,
  onChangePath,
}) => {
  const t = useI18n();
  const { dispatch } = useSaveValidationContext();
  const [isEmptyPath, setIsEmptyPath] = useState(true);
  const [isInvalidPath, setIsInvalidPath] = useState(false);
  const isAllEmptyValues = !allPaths?.some((v) => v !== '');
  const error = useMemo(() => {
    return disableValidation
      ? ''
      : isEmptyPath && index === 0 && isAllEmptyValues && required
        ? t(ErrorI18nKey.RequiredProperty)
        : isInvalidPath
          ? t(ErrorI18nKey.InvalidPath)
          : '';
  }, [disableValidation, isEmptyPath, index, isAllEmptyValues, required, t, isInvalidPath]);

  useEffect(() => {
    setIsEmptyPath(path === '');
    setIsInvalidPath(!isValidRoutePath(path));
  }, [path]);

  useEffect(() => {
    if (!trackGlobalValidity) return;
    dispatch({ type: ValidationActionType.SetField, field: 'path ' + index, isValid: !error });
  }, [dispatch, error, index, trackGlobalValidity]);

  return (
    <div className={'flex flex-row gap-x-2 items-start'}>
      <div className={classNames(STANDARD_CONTROL_WIDTH)}>
        <Input
          id={`path-${index}`}
          value={path}
          disabled={disabled}
          placeholder={t(EntityPlaceholdersI18nKey.PathUrl)}
          labelProps={{ label: index === 0 ? label : '', required }}
          onChange={(value) => onChangePath(index, value)}
          error={error}
          invalid={!!error}
        />
      </div>
      {!disabled && (
        <RemoveButton onClick={() => onRemove(index)} className={index === 0 ? LABELLED_FIELD_TOP_OFFSET : ''} />
      )}
    </div>
  );
};

export default Path;
