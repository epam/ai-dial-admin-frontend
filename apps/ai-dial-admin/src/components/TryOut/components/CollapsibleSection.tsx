'use client';
import { FC, PropsWithChildren, ReactNode, useCallback, useState } from 'react';

import { GhostIconButton, ElementSize } from '@epam/ai-dial-ui-kit';
import { IconMaximize } from '@tabler/icons-react';
import classNames from 'classnames';

import Accordion from '@/src/components/Common/Accordion/Accordion';
import FullscreenViewer from '@/src/components/Common/FullscreenViewer/FullscreenViewer';
import { RunsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { ViewerContentType } from '@/src/types/evaluation';

interface Props {
  title: string;
  growOnOpen?: boolean;
  defaultOpen?: boolean;
  headerIcon?: ReactNode;
  fullViewContent?: string;
}

const CollapsibleSection: FC<PropsWithChildren<Props>> = ({
  title,
  growOnOpen = false,
  defaultOpen = true,
  headerIcon,
  fullViewContent,
  children,
}) => {
  const t = useI18n();
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const onCollapsedChange = useCallback((isCollapsed: boolean) => setIsOpen(!isCollapsed), []);
  const onOpenFullscreen = useCallback(() => setIsFullscreen(true), []);
  const onCloseFullscreen = useCallback(() => setIsFullscreen(false), []);

  const hasActions = !!headerIcon || !!fullViewContent;
  const actionButtons = hasActions ? (
    <div className="flex items-center gap-x-2">
      {headerIcon}
      {fullViewContent && (
        <GhostIconButton
          size={ElementSize.Small}
          icon={<IconMaximize size={16} aria-hidden />}
          aria-label={t(RunsI18nKey.OpenFullscreen)}
          onClick={onOpenFullscreen}
        />
      )}
    </div>
  ) : undefined;

  return (
    <>
      <Accordion
        title={title}
        collapsed={!defaultOpen}
        actionButtons={actionButtons}
        shouldFillHeight={growOnOpen}
        containerClassName={classNames({ 'shrink-0': isOpen && !growOnOpen })}
        // The viewers span the full width of the panel rather than aligning with the title.
        contentClassName={classNames('px-0', { 'min-h-0 overflow-y-auto': growOnOpen })}
        onCollapsedChange={onCollapsedChange}
      >
        {/* Mounted only while open: the content is a Monaco editor, too heavy to keep alive collapsed. */}
        {isOpen && children}
      </Accordion>
      <FullscreenViewer
        isOpen={isFullscreen}
        title={title}
        content={fullViewContent || ''}
        contentType={ViewerContentType.Json}
        onClose={onCloseFullscreen}
      />
    </>
  );
};

export default CollapsibleSection;
