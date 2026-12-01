import { FC, ReactNode, useCallback } from 'react';
import { Accordion as KitAccordion, AccordionCaretPosition } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';

import { ErrorI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  title: string;
  /** Secondary text under the title. */
  description?: string;
  /** Initial state; the section manages its own open state afterwards. */
  collapsed?: boolean;
  collapsible?: boolean;
  /**
   * Controls at the inline end of the header. They sit beside the toggle, not inside it: the kit header
   * is one `<button>`, which cannot hold another control.
   */
  actionButtons?: ReactNode;
  children?: ReactNode;
  containerClassName?: string;
  contentClassName?: string;
  errorIndicator?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

const SECTION_HEADING_LEVEL = 3;

/** The kit `Accordion` drawn as this app's unframed form section. */
const Accordion: FC<Props> = ({
  title,
  description,
  collapsed = true,
  collapsible = true,
  actionButtons,
  children,
  containerClassName,
  contentClassName,
  errorIndicator,
  onCollapsedChange,
}) => {
  const t = useI18n();

  const onToggle = useCallback((isExpanded: boolean) => onCollapsedChange?.(!isExpanded), [onCollapsedChange]);

  // The dot is decorative; the error reaches assistive tech through the header's name instead.
  const titleNode = (
    <span
      // The kit header sets body size; a section title in this app is small semibold, as before the migration.
      className="flex items-center gap-2 dial-small-semi-text"
      // A static header is plain text, so it can be the heading itself.
      role={collapsible ? undefined : 'heading'}
      aria-level={collapsible ? undefined : SECTION_HEADING_LEVEL}
    >
      {title}
      {errorIndicator && <span aria-hidden className="size-2 shrink-0 rounded bg-control-error-active" />}
    </span>
  );
  const accessibleName = errorIndicator ? `${title}, ${t(ErrorI18nKey.Error)}` : title;

  return (
    <div className={classNames('group/accordion relative', containerClassName)}>
      {/* The kit toggle is not wrapped in a heading, and a heading role inside a button is not exposed,
          so a collapsible section keeps its place in the page outline through a visually hidden one,
          named rather than filled so the title text is not in the page twice. */}
      {collapsible && <div role="heading" aria-level={SECTION_HEADING_LEVEL} aria-label={title} className="sr-only" />}
      <KitAccordion
        title={titleNode}
        ariaLabel={accessibleName}
        description={description}
        defaultExpanded={!collapsed}
        nonCollapsible={!collapsible}
        caretPosition={AccordionCaretPosition.Start}
        onToggle={onToggle}
        // A flat, unframed header flush with the fields around it: the kit's inset and rounded hover fill
        // read as a box of their own on a form page.
        headerClassName={classNames('px-0 rounded-none hover:bg-transparent', { 'min-h-8': !!actionButtons })}
        // Aligns the content with the title text: past the caret (16px + 8px gap) when there is one.
        contentClassName={classNames('flex flex-col', collapsible ? 'px-6' : 'px-0', contentClassName)}
      >
        {children}
      </KitAccordion>
      {actionButtons && <div className="absolute right-0 top-3 flex h-8 items-center">{actionButtons}</div>}
    </div>
  );
};

export default Accordion;
