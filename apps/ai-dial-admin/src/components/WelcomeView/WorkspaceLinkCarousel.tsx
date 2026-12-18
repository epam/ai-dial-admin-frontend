'use client';

import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import Link from 'next/link';
import { FC, useCallback, useEffect, useId, useRef, useState } from 'react';

import { MenuGroupConfiguration } from '@/src/components/Menu/menu-configuration';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';

const LINK_GAP = 8;
const CONTROLS_WIDTH = 68;
const LINK_CLASS = 'rounded-md bg-layer-sunken px-2.5 py-1.5 dial-small-semi-text text-accent';

export const getCarouselPages = (widths: number[], containerWidth: number): number[][] => {
  if (!widths.length) return [];
  const totalWidth = widths.reduce((total, width) => total + width, 0) + LINK_GAP * (widths.length - 1);
  const pageWidth = Math.max(1, containerWidth - (totalWidth > containerWidth ? CONTROLS_WIDTH : 0));
  const pages: number[][] = [[]];
  let usedWidth = 0;

  widths.forEach((width, index) => {
    const page = pages[pages.length - 1];
    if (page.length && usedWidth + LINK_GAP + width > pageWidth) {
      pages.push([index]);
      usedWidth = width;
    } else {
      usedWidth += (page.length ? LINK_GAP : 0) + width;
      page.push(index);
    }
  });
  return pages;
};

interface Props {
  items: MenuGroupConfiguration['items'];
  searchTerm: string;
  headingId: string;
}

const WorkspaceLinkCarousel: FC<Props> = ({ items, searchTerm, headingId }) => {
  const t = useI18n();
  const id = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<number[][]>(() => [items.map((_, index) => index)]);
  const [currentPage, setCurrentPage] = useState(0);

  const updatePages = useCallback(() => {
    const container = containerRef.current;
    const labels = measureRef.current?.children;
    if (!container || !labels || !container.clientWidth || labels.length !== items.length) return;
    const widths = Array.from(labels, (label) => label.getBoundingClientRect().width);
    const nextPages = getCarouselPages(widths, container.clientWidth);
    setPages((previous) => (JSON.stringify(previous) === JSON.stringify(nextPages) ? previous : nextPages));
  }, [items.length]);

  const updateCurrentPage = () => {
    const element = scrollRef.current;
    if (element?.clientWidth) setCurrentPage(Math.round(element.scrollLeft / element.clientWidth));
  };

  useEffect(() => {
    const container = containerRef.current;
    const labels = measureRef.current?.children;
    if (!container || !labels) return;
    updatePages();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updatePages);
    observer.observe(container);
    Array.from(labels).forEach((label) => observer.observe(label));
    return () => observer.disconnect();
  }, [items, updatePages]);

  useEffect(() => {
    const element = scrollRef.current;
    const index = searchTerm ? items.findIndex((item) => t(item.key).toLocaleLowerCase().includes(searchTerm)) : -1;
    const pageIndex = pages.findIndex((page) => page.includes(index));
    if (element?.clientWidth && pageIndex >= 0) element.scrollTo({ left: pageIndex * element.clientWidth });
  }, [items, pages, searchTerm, t]);

  useEffect(() => {
    setCurrentPage((previous) => Math.min(previous, Math.max(0, pages.length - 1)));
  }, [pages.length]);

  const scrollByPage = (direction: -1 | 1) => {
    const element = scrollRef.current;
    if (element) element.scrollBy({ left: direction * element.clientWidth });
  };

  return (
    <div ref={containerRef} className="relative mt-auto flex min-w-0 items-center gap-2">
      <div className="pointer-events-none invisible absolute size-0 overflow-hidden" aria-hidden="true">
        <div ref={measureRef} className="flex w-max gap-2">
          {items.map((item) => (
            <span key={item.key} className={`${LINK_CLASS} whitespace-nowrap`}>
              {t(item.key)}
            </span>
          ))}
        </div>
      </div>
      <div
        ref={scrollRef}
        id={id}
        role="group"
        aria-labelledby={headingId}
        onScroll={() => {
          updateCurrentPage();
          updatePages();
        }}
        className="flex min-w-0 flex-1 snap-x snap-mandatory overflow-x-auto motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {pages.map((page) => (
          <ul key={page[0]} className="flex w-full shrink-0 snap-start items-start gap-2">
            {page.map((index) => {
              const item = items[index];
              return (
                item && (
                  <li key={item.key} className="min-w-0 max-w-full">
                    <Link href={item.href} className={`${LINK_CLASS} block break-words hover:bg-control-accent-alpha`}>
                      {t(item.key)}
                    </Link>
                  </li>
                )
              );
            })}
          </ul>
        ))}
      </div>
      {pages.length > 1 && (
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            aria-label={t(ButtonsI18nKey.Previous)}
            aria-describedby={headingId}
            aria-controls={id}
            disabled={currentPage <= 0}
            onClick={() => scrollByPage(-1)}
            className="flex size-7 items-center justify-center rounded-md text-secondary hover:bg-control-accent-alpha disabled:opacity-40"
          >
            <IconChevronLeft {...BASE_BUTTON_ICON_PROPS} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t(ButtonsI18nKey.Next)}
            aria-describedby={headingId}
            aria-controls={id}
            disabled={currentPage >= pages.length - 1}
            onClick={() => scrollByPage(1)}
            className="flex size-7 items-center justify-center rounded-md text-secondary hover:bg-control-accent-alpha disabled:opacity-40"
          >
            <IconChevronRight {...BASE_BUTTON_ICON_PROPS} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};

export default WorkspaceLinkCarousel;
