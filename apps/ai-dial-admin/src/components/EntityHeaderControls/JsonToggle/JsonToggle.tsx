'use client';

import { FC, ReactNode, useEffect, useState } from 'react';

import { Switch } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';

import { EntitiesI18nKey } from '@/src/constants/i18n';
import { useIsMobileScreen } from '@/src/hooks/use-is-mobile-screen';
import { useIsOnlyTabletScreen } from '@/src/hooks/use-is-tablet-screen';
import { useI18n } from '@/src/locales/client';

interface Props {
  isEditorEnabled?: boolean;
  isEditorDisabled?: boolean;
  children?: ReactNode;
  onToggleEditor?: () => void;
}

const JsonToggles: FC<Props> = ({ children, isEditorEnabled, isEditorDisabled, onToggleEditor }) => {
  const t = useI18n();
  const staticEditorClassName = 'flex shrink-0 flex-row gap-x-4 items-center whitespace-nowrap';
  const isTablet = useIsOnlyTabletScreen();
  const isMobile = useIsMobileScreen();
  const [editorClassName, setEditorClassName] = useState(staticEditorClassName);

  useEffect(() => {
    setEditorClassName(
      classNames(
        staticEditorClassName,
        isTablet ? 'ml-3 pl-3 border-l-tertiary border-l h-full flex items-center' : isMobile && 'hidden',
      ),
    );
  }, [isTablet, isMobile]);

  return (
    <div className={editorClassName}>
      {!isEditorEnabled && <div className="w-px h-6 bg-control-neutral-hover-muted"></div>}
      {children}

      <div className="h-auto">
        <Switch
          id="jsonEditor"
          isOn={isEditorEnabled}
          labelProps={{ label: t(EntitiesI18nKey.JSONEditor) }}
          disabled={isEditorDisabled}
          onChange={onToggleEditor}
        />
      </div>
    </div>
  );
};

export default JsonToggles;
