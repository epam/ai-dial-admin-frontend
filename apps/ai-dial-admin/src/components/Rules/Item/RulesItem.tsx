'use client';

import { Dispatch, FC, ReactNode, SetStateAction, useCallback, useEffect, useRef, useState } from 'react';

import classNames from 'classnames';

import { DialRule } from '@/src/models/dial/rule';
import RulesItemBody from '@/src/components/Rules/Item/RulesItemBody';
import RulesItemHeader from '@/src/components/Rules/Item/RulesItemHeader';

interface Props {
  children?: ReactNode;
  rules: DialRule[];
  rulesToInclude?: DialRule[];
  rulesToExclude?: DialRule[];
  folderName?: string;
  folderDescription?: string;
  indentIndex: number;
  isAlwaysToggled?: boolean;
  isReadonly?: boolean;
  setLastRuleOffset?: Dispatch<SetStateAction<number>>;
  onChange?: (rules: DialRule[]) => void;
}

const RULE_INDENT = 16;

const RulesItem: FC<Props> = ({
  children,
  rules,
  rulesToInclude,
  rulesToExclude,
  folderName,
  folderDescription,
  indentIndex,
  isAlwaysToggled,
  isReadonly,
  setLastRuleOffset,
  onChange,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isCollapsed, setIsCollapsed] = useState(!isAlwaysToggled ? !setLastRuleOffset : false);

  const toggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  useEffect(() => {
    setIsCollapsed(!isAlwaysToggled ? !setLastRuleOffset : false);
    const observer = new ResizeObserver(() => {
      if (ref.current && headerRef.current) {
        const height = headerRef.current.offsetHeight;
        setHeaderHeight(height);
        setLastRuleOffset?.(ref.current.offsetHeight - height / 2);
      }
    });
    if (ref.current) {
      observer.observe(ref.current);
    }
    if (headerRef.current) {
      observer.observe(headerRef.current);
    }
    return () => observer.disconnect();
  }, [isAlwaysToggled, setLastRuleOffset]);

  return (
    <div ref={ref} className={classNames('flex flex-1 min-w-0', !folderName && 'border border-primary')}>
      <div
        style={{ width: `${RULE_INDENT * indentIndex}px`, height: `${headerHeight}px` }}
        className="flex items-center shrink-0"
      >
        <div
          aria-hidden="true"
          data-testid="folder-rule-connector"
          className="h-px w-full text-success bg-current"
        ></div>
      </div>
      <div
        // A folder is an unframed section on the connector line, like the Common Accordion; only the
        // folder-less permissions block keeps its panel inside the bordered frame above.
        className={classNames(
          'flex-1 flex flex-col min-w-0',
          folderName ? 'pl-2' : 'bg-layer-raised py-4 px-6 rounded',
        )}
      >
        <div ref={headerRef} className={classNames(!isCollapsed && 'mb-4')}>
          <RulesItemHeader
            folderName={folderName}
            folderDescription={folderDescription}
            isCollapsed={isCollapsed}
            toggleCollapse={toggleCollapse}
            isAlwaysToggled={isAlwaysToggled}
          >
            {children}
          </RulesItemHeader>
        </div>
        <div className={classNames('flex flex-col h-full', isCollapsed && 'hidden')}>
          <RulesItemBody
            rules={rules}
            rulesToExclude={rulesToExclude}
            rulesToInclude={rulesToInclude}
            folderName={folderName}
            isReadonly={isReadonly}
            isLast={!!setLastRuleOffset}
            onChange={onChange}
          />
        </div>
      </div>
    </div>
  );
};

export default RulesItem;
