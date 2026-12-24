'use client';

import { FC, ReactNode, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { Dropdown, DropdownItem, GhostIconButton } from '@epam/ai-dial-ui-kit';
import { IconDots } from '@tabler/icons-react';

import HeaderActionButton from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/HeaderActionButton';
import {
  AdaptiveHeaderAction,
  AdaptiveHeaderActionsConfig,
} from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/models';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useDetailHeaderTitle } from '@/src/context/DetailHeaderContext';
import { HeaderActionsContext } from '@/src/context/HeaderActionsContext';
import { useIsTabletScreen } from '@/src/hooks/use-is-tablet-screen';
import { useI18n } from '@/src/locales/client';

interface RegisteredActions {
  id: string;
  actions: AdaptiveHeaderAction[];
}

interface Props {
  actions?: AdaptiveHeaderActionsConfig;
  deleteAction?: AdaptiveHeaderAction;
  /** Rendered before actions inside the right-aligned group (stays visible when actions collapse). */
  prefix?: ReactNode;
  /** May declare further actions with `HeaderActions`; stays mounted when the row collapses. */
  children?: ReactNode;
}

const GAP_PX = 16;
const TITLE_GAP_PX = 12;
const MIN_TITLE_WIDTH_PX = 240;

const getSpareTitleWidth = (title: HTMLElement): number =>
  Array.from(title.children)
    .slice(1)
    .reduce((spare, badge) => {
      const width = (badge as HTMLElement).offsetWidth;
      return width > 0 ? spare - width - TITLE_GAP_PX : spare;
    }, title.clientWidth - MIN_TITLE_WIDTH_PX);

const AdaptiveHeaderActions: FC<Props> = ({ actions, deleteAction, prefix, children }) => {
  const t = useI18n();
  const isTablet = useIsTabletScreen();
  const titleRef = useDetailHeaderTitle();
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const prefixRef = useRef<HTMLDivElement>(null);
  const [isCompact, setIsCompact] = useState(false);
  const [registered, setRegistered] = useState<RegisteredActions[]>([]);

  const registry = useMemo(
    () => ({
      register: (id: string, next: AdaptiveHeaderAction[]) =>
        setRegistered((current) =>
          current.some((entry) => entry.id === id)
            ? current.map((entry) => (entry.id === id ? { id, actions: next } : entry))
            : [...current, { id, actions: next }],
        ),
      unregister: (id: string) => setRegistered((current) => current.filter((entry) => entry.id !== id)),
    }),
    [],
  );

  const leading = actions?.leading ?? [];
  const trailing = [...(actions?.trailing ?? []), ...registered.flatMap((entry) => entry.actions)];
  const removal = deleteAction ? [deleteAction] : [];
  const hasPrefix = prefix != null;
  const rowActions = [...leading, ...removal, ...trailing];
  const menuActions = [...leading, ...trailing, ...removal];

  useLayoutEffect(() => {
    const container = containerRef.current;
    const measure = measureRef.current;
    if (!container || !measure) {
      return;
    }
    const title = isTablet ? null : titleRef?.current;

    const update = () => {
      const prefixWidth = prefixRef.current?.offsetWidth ?? 0;
      const needed = measure.scrollWidth + (prefixWidth > 0 ? prefixWidth + GAP_PX : 0);
      const available = container.clientWidth + (title ? getSpareTitleWidth(title) : 0);
      setIsCompact(needed > Math.max(available, 0) + 1);
    };

    update();
    const observer = new ResizeObserver(update);
    [container, measure, prefixRef.current, title, ...(title?.children ?? [])].forEach(
      (element) => element && observer.observe(element),
    );
    return () => observer.disconnect();
  }, [isTablet, titleRef, hasPrefix]);

  const renderRow = () => rowActions.map((action) => <HeaderActionButton key={action.id} action={action} />);

  const menuItems = menuActions.map(
    (action): DropdownItem => ({
      key: action.id,
      label: action.label,
      icon: action.icon,
      disabled: action.disabled,
      danger: action.appearance === 'danger',
      children: action.items,
      onClick: action.onClick,
    }),
  );

  return (
    <HeaderActionsContext.Provider value={registry}>
      <div
        ref={containerRef}
        className="relative flex-1 min-w-0 flex flex-row items-center justify-end"
        style={{ gap: GAP_PX }}
      >
        <div
          ref={measureRef}
          className="absolute left-0 top-0 invisible pointer-events-none -z-10 flex w-max flex-row items-center whitespace-nowrap"
          style={{ gap: GAP_PX }}
          aria-hidden
          inert
        >
          {renderRow()}
        </div>

        {hasPrefix ? (
          <div ref={prefixRef} className="shrink-0">
            {prefix}
          </div>
        ) : null}

        {isCompact ? (
          <Dropdown items={menuItems} listClassName="min-w-[200px]" placement="bottom-end">
            <GhostIconButton
              aria-label={t(ButtonsI18nKey.ShowMore)}
              icon={<IconDots {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
              className="shrink-0"
            />
          </Dropdown>
        ) : (
          rowActions.length > 0 && (
            <div className="flex flex-row items-center" style={{ gap: GAP_PX }}>
              {renderRow()}
            </div>
          )
        )}
        {children}
      </div>
    </HeaderActionsContext.Provider>
  );
};

export default AdaptiveHeaderActions;
