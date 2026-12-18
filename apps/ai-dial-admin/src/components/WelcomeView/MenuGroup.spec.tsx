import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { MenuGroupConfiguration } from '@/src/components/Menu/menu-configuration';
import { ButtonsI18nKey, MenuI18nKey } from '@/src/constants/i18n';
import { ApplicationRoute } from '@/src/types/routes';
import MenuGroup from './MenuGroup';
import { getCarouselPages } from './WorkspaceLinkCarousel';

const menuGroup: MenuGroupConfiguration = {
  key: MenuI18nKey.Entities,
  descriptionKey: MenuI18nKey.EntitiesDescription,
  items: [
    { key: MenuI18nKey.Models, href: ApplicationRoute.Models },
    { key: MenuI18nKey.Applications, href: ApplicationRoute.Applications },
    { key: MenuI18nKey.Toolsets, href: ApplicationRoute.Toolsets },
    { key: MenuI18nKey.Interceptors, href: ApplicationRoute.Interceptors },
    { key: MenuI18nKey.Routes, href: ApplicationRoute.Routes },
  ],
};

const measureCarousel = () => {
  const row = screen.getByRole('group', { name: MenuI18nKey.Entities });
  const container = row.parentElement!;
  Object.defineProperty(container, 'clientWidth', { configurable: true, value: 300 });
  Object.defineProperty(row, 'clientWidth', { configurable: true, value: 232 });
  Object.defineProperty(row, 'scrollLeft', { configurable: true, writable: true, value: 0 });
  container.querySelectorAll('[aria-hidden="true"] span').forEach((label, index) => {
    label.getBoundingClientRect = vi.fn(() => ({ width: [70, 90, 70, 60, 90][index] }) as DOMRect);
  });
  row.scrollBy = vi.fn();
  row.scrollTo = vi.fn();
  fireEvent.scroll(row);
  return row;
};

describe('workspace link carousel', () => {
  test.each([MenuI18nKey.Entities, MenuI18nKey.Builders, MenuI18nKey.Artifacts, MenuI18nKey.Analytics])(
    'uses the accent color for the %s workspace icon',
    (key) => {
      render(
        <MenuGroup
          menuGroup={{ ...menuGroup, key, icon: <span role="img" aria-label="Workspace icon" /> }}
          searchTerm=""
        />,
      );
      expect(screen.getByRole('img', { name: 'Workspace icon' }).parentElement).toHaveClass('text-accent');
    },
  );

  test('renders every destination without controls when the links fit', () => {
    render(<MenuGroup menuGroup={menuGroup} searchTerm="" />);
    const row = screen.getByRole('group', { name: MenuI18nKey.Entities });
    expect(row).toHaveClass('overflow-x-auto', 'snap-mandatory', 'motion-safe:scroll-smooth');
    expect(screen.getByText(MenuI18nKey.EntitiesDescription)).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(5);
    expect(screen.getByRole('link', { name: MenuI18nKey.Routes })).toHaveAttribute('href', ApplicationRoute.Routes);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('packs whole links by their widths and handles an oversized label', () => {
    expect(getCarouselPages([], 300)).toEqual([]);
    expect(getCarouselPages([50, 90, 100], 300)).toEqual([[0, 1, 2]]);
    expect(getCarouselPages([70, 90, 70, 60, 90], 300)).toEqual([[0, 1], [2, 3], [4]]);
    expect(getCarouselPages([300, 40], 200)).toEqual([[0], [1]]);
  });

  test('places accessible navigation beside the links and disables it at each edge', () => {
    render(<MenuGroup menuGroup={menuGroup} searchTerm="" />);
    const row = measureCarousel();
    const previous = screen.getByRole('button', { name: ButtonsI18nKey.Previous });
    const next = screen.getByRole('button', { name: ButtonsI18nKey.Next });
    expect(previous).toBeDisabled();
    expect(next).toBeEnabled();
    expect(next.parentElement?.parentElement).toBe(row.parentElement);
    expect(next).toHaveAccessibleDescription(MenuI18nKey.Entities);
    expect(next).toHaveAttribute('aria-controls', row.id);
    expect(screen.getByRole('link', { name: MenuI18nKey.Routes })).toHaveClass('break-words');
    fireEvent.click(next);
    expect(row.scrollBy).toHaveBeenCalledWith({ left: 232 });

    row.scrollLeft = 464;
    fireEvent.scroll(row);
    expect(previous).toBeEnabled();
    expect(next).toBeDisabled();
    fireEvent.click(previous);
    expect(row.scrollBy).toHaveBeenCalledWith({ left: -232 });
  });

  test('scrolls to the page containing a matching destination', () => {
    const { rerender } = render(<MenuGroup menuGroup={menuGroup} searchTerm="" />);
    const row = measureCarousel();
    rerender(<MenuGroup menuGroup={menuGroup} searchTerm={MenuI18nKey.Routes.toLocaleLowerCase()} />);
    expect(row.scrollTo).toHaveBeenCalledWith({ left: 464 });
    expect(screen.getAllByRole('link')).toHaveLength(5);
  });

  test('removes controls when the row becomes wide enough', () => {
    render(<MenuGroup menuGroup={menuGroup} searchTerm="" />);
    const row = measureCarousel();
    row.scrollLeft = 464;
    fireEvent.scroll(row);
    Object.defineProperty(row.parentElement!, 'clientWidth', { configurable: true, value: 600 });
    fireEvent.scroll(row);
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Next })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(5);
  });
});
