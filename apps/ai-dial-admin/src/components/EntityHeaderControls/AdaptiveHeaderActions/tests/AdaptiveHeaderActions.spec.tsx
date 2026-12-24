import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';

import AdaptiveHeaderActions from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/AdaptiveHeaderActions';
import HeaderActions from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/HeaderActions';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import { DetailHeaderContext } from '@/src/context/DetailHeaderContext';

const dropdownItemsSpy = vi.fn();

vi.mock('@epam/ai-dial-ui-kit', async () => {
  const actual = await vi.importActual<typeof import('@epam/ai-dial-ui-kit')>('@epam/ai-dial-ui-kit');
  return {
    ...actual,
    Dropdown: ({ items, children }: { items: unknown[]; children: React.ReactNode }) => {
      dropdownItemsSpy(items);
      return <div data-testid="overflow-dropdown">{children}</div>;
    },
  };
});

const renderActions = (onExport = vi.fn()) =>
  render(
    <AdaptiveHeaderActions
      actions={{
        trailing: [
          {
            id: 'export',
            label: 'Export',
            icon: <span>export-icon</span>,
            onClick: onExport,
          },
        ],
      }}
      deleteAction={{
        id: 'delete',
        label: ButtonsI18nKey.Delete,
        icon: <span>delete-icon</span>,
        onClick: vi.fn(),
        appearance: 'danger',
      }}
    />,
  );

const stubResizeObserver = (available: number, needed: number) => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      private callback: ResizeObserverCallback;
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
      }
      observe(target: Element) {
        const measure = target.querySelector('[aria-hidden="true"]') as HTMLElement | null;
        if (measure) {
          Object.defineProperty(target, 'clientWidth', { configurable: true, value: available });
          Object.defineProperty(measure, 'scrollWidth', { configurable: true, value: needed });
        }
        this.callback([], this as unknown as ResizeObserver);
      }
      disconnect() {}
      unobserve() {}
    },
  );
};

describe('AdaptiveHeaderActions', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    dropdownItemsSpy.mockClear();
  });

  test('collapses to overflow menu when actions do not fit', () => {
    stubResizeObserver(200, 500);

    renderActions();

    expect(screen.getByRole('button', { name: ButtonsI18nKey.ShowMore })).toBeInTheDocument();
    expect(dropdownItemsSpy).toHaveBeenCalled();
    const items = dropdownItemsSpy.mock.calls.at(-1)?.[0] as { key: string }[];
    expect(items.map((item) => item.key)).toEqual(['export', 'delete']);
  });

  test('collapses leading actions without a delete action', () => {
    stubResizeObserver(200, 500);

    render(
      <AdaptiveHeaderActions
        actions={{
          leading: [
            {
              id: 'export',
              label: 'Export',
              icon: <span>export-icon</span>,
              onClick: vi.fn(),
              appearance: 'ghost',
            },
          ],
        }}
      />,
    );

    expect(screen.getByRole('button', { name: ButtonsI18nKey.ShowMore })).toBeInTheDocument();
    const items = dropdownItemsSpy.mock.calls.at(-1)?.[0] as { key: string }[];
    expect(items.map((item) => item.key)).toEqual(['export']);
  });

  test('renders expanded action buttons when there is enough space', async () => {
    stubResizeObserver(800, 300);
    const user = userEvent.setup();
    const onExport = vi.fn();

    renderActions(onExport);

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.ShowMore })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Export' }));
    expect(onExport).toHaveBeenCalled();
  });

  test('renders prefix before expanded actions and keeps it when collapsed', () => {
    stubResizeObserver(200, 500);

    render(
      <AdaptiveHeaderActions
        actions={{
          leading: [
            {
              id: 'schema',
              label: 'Schema',
              icon: <span>schema-icon</span>,
              onClick: vi.fn(),
              appearance: 'ghost',
            },
          ],
        }}
        prefix={<button type="button">More</button>}
      />,
    );

    expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ButtonsI18nKey.ShowMore })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Schema' })).not.toBeInTheDocument();
  });

  test('expands again when available width recovers after compact', () => {
    let available = 200;
    const needed = 500;
    const callbacks: ResizeObserverCallback[] = [];

    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          callbacks.push(callback);
        }
        observe(target: Element) {
          Object.defineProperty(target, 'clientWidth', {
            configurable: true,
            get: () => available,
          });
          const measure = target.querySelector('[aria-hidden="true"]') as HTMLElement | null;
          if (measure) {
            Object.defineProperty(measure, 'scrollWidth', { configurable: true, value: needed });
          }
          callbacks.at(-1)?.([], this as unknown as ResizeObserver);
        }
        disconnect() {}
        unobserve() {}
      },
    );

    const { rerender } = renderActions();
    expect(screen.getByRole('button', { name: ButtonsI18nKey.ShowMore })).toBeInTheDocument();

    available = 800;
    callbacks.forEach((callback) => callback([], {} as ResizeObserver));
    rerender(
      <AdaptiveHeaderActions
        actions={{
          trailing: [
            {
              id: 'export',
              label: 'Export',
              icon: <span>export-icon</span>,
              onClick: vi.fn(),
            },
          ],
        }}
        deleteAction={{
          id: 'delete',
          label: ButtonsI18nKey.Delete,
          icon: <span>delete-icon</span>,
          onClick: vi.fn(),
          appearance: 'danger',
        }}
      />,
    );
    callbacks.forEach((callback) => callback([], {} as ResizeObserver));

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.ShowMore })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export' })).toBeInTheDocument();
  });

  test('lists declared actions between trailing ones and Delete in the menu', () => {
    stubResizeObserver(200, 500);
    const items = [{ key: 'all', label: 'All traces' }];

    render(
      <AdaptiveHeaderActions
        actions={{ trailing: [{ id: 'export', label: 'Export' }] }}
        deleteAction={{ id: 'delete', label: ButtonsI18nKey.Delete, appearance: 'danger' }}
      >
        <HeaderActions actions={[{ id: 'traces', label: 'Traces', items }]} />
      </AdaptiveHeaderActions>,
    );

    expect(dropdownItemsSpy.mock.lastCall?.[0]).toEqual([
      expect.objectContaining({ key: 'export', danger: false }),
      expect.objectContaining({ key: 'traces', children: items }),
      expect.objectContaining({ key: 'delete', danger: true }),
    ]);
  });

  test('follows declared actions as they change and unmount', () => {
    stubResizeObserver(800, 300);
    const renderWith = (label?: string) => (
      <AdaptiveHeaderActions>{label && <HeaderActions actions={[{ id: 'run', label }]} />}</AdaptiveHeaderActions>
    );

    const { rerender } = render(renderWith('Run'));
    expect(screen.getByRole('button', { name: 'Run' })).toBeInTheDocument();

    rerender(renderWith('Stop'));
    expect(screen.queryByRole('button', { name: 'Run' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument();

    rerender(renderWith());
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('renders declared actions as plain buttons outside the adaptive row', () => {
    render(<HeaderActions actions={[{ id: 'run', label: 'Run' }]} />);

    expect(screen.getByRole('button', { name: 'Run' })).toBeInTheDocument();
  });

  test.each([
    [800, false],
    [500, true],
  ])('with a %ipx title block, collapsed is %s', (titleWidth, isCollapsed) => {
    stubResizeObserver(100, 500);
    const title = document.createElement('div');
    Object.defineProperty(title, 'clientWidth', { configurable: true, get: () => titleWidth });
    const badges = document.createElement('div');
    Object.defineProperty(badges, 'offsetWidth', { value: 50 });
    title.append(document.createElement('div'), badges);

    render(
      <DetailHeaderContext.Provider value={{ current: title }}>
        <AdaptiveHeaderActions actions={{ trailing: [{ id: 'export', label: 'Export' }] }} />
      </DetailHeaderContext.Provider>,
    );

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.ShowMore }) !== null).toBe(isCollapsed);
  });
});
