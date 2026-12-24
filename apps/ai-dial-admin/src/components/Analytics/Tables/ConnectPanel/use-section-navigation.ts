import { RefCallback, useCallback, useRef, useState } from 'react';

import { ConnectSection, RegisterHeading } from '@/src/components/Analytics/Tables/ConnectPanel/models';
import { getCurrentSection } from '@/src/components/Analytics/Tables/ConnectPanel/utils';

const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Tab']);

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

interface SectionNavigation {
  contentRef: RefCallback<HTMLElement>;
  currentSection: ConnectSection;
  registerHeading: RegisterHeading;
  onSelectSection: (id: ConnectSection) => void;
  onScroll: () => void;
}

const getHeadingTop = (content: HTMLElement, heading: HTMLElement): number =>
  heading.getBoundingClientRect().top - content.getBoundingClientRect().top + content.scrollTop;

export const useSectionNavigation = (sections: ConnectSection[]): SectionNavigation => {
  const contentElementRef = useRef<HTMLElement | null>(null);
  const headingsRef = useRef(new Map<ConnectSection, HTMLElement>());
  const isSectionHeldRef = useRef(false);
  const [currentSection, setCurrentSection] = useState(sections[0]);

  const registerHeading = useCallback<RegisterHeading>((id, heading) => {
    if (heading) headingsRef.current.set(id, heading);
    else headingsRef.current.delete(id);
  }, []);

  const onSelectSection = useCallback((id: ConnectSection) => {
    const content = contentElementRef.current;
    const heading = headingsRef.current.get(id);
    if (!content || !heading) return;

    isSectionHeldRef.current = true;
    setCurrentSection(id);
    heading.focus({ preventScroll: true });
    content.scrollTo({
      top: getHeadingTop(content, heading),
      behavior: window.matchMedia(REDUCED_MOTION_QUERY).matches ? 'instant' : 'smooth',
    });
  }, []);

  const onScroll = useCallback(() => {
    const content = contentElementRef.current;
    if (!content || isSectionHeldRef.current) return;

    const offsets = sections.flatMap((id) => {
      const heading = headingsRef.current.get(id);
      return heading ? [{ id, top: getHeadingTop(content, heading) }] : [];
    });
    const current = getCurrentSection(offsets, content);
    if (current) setCurrentSection(current);
  }, [sections]);

  const contentRef = useCallback<RefCallback<HTMLElement>>((content) => {
    if (!content) return;
    contentElementRef.current = content;

    const onRelease = () => {
      isSectionHeldRef.current = false;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.has(event.key)) onRelease();
    };
    content.addEventListener('wheel', onRelease, { passive: true });
    content.addEventListener('touchmove', onRelease, { passive: true });
    content.addEventListener('pointerdown', onRelease);
    content.addEventListener('keydown', onKeyDown);

    return () => {
      contentElementRef.current = null;
      content.removeEventListener('wheel', onRelease);
      content.removeEventListener('touchmove', onRelease);
      content.removeEventListener('pointerdown', onRelease);
      content.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return { contentRef, currentSection, registerHeading, onSelectSection, onScroll };
};
