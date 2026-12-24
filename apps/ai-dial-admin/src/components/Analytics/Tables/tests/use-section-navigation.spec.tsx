import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { ConnectSection } from '@/src/components/Analytics/Tables/ConnectPanel/models';
import { useSectionNavigation } from '@/src/components/Analytics/Tables/ConnectPanel/use-section-navigation';

const SECTIONS = [ConnectSection.Authentication, ConnectSection.ReadData, ConnectSection.WriteData];
const HEADING_TOPS = [0, 400, 950];
const CONTENT_TOP = 100;

const scrollTo = vi.fn();

const Harness = () => {
  const { contentRef, currentSection, registerHeading, onSelectSection, onScroll } = useSectionNavigation(SECTIONS);
  return (
    <>
      <output>{currentSection}</output>
      {SECTIONS.map((id) => (
        <button key={id} type="button" onClick={() => onSelectSection(id)}>
          {`go ${id}`}
        </button>
      ))}
      <div ref={contentRef} role="region" aria-label="content" onScroll={onScroll}>
        {SECTIONS.map((id) => (
          <h3 key={id} ref={(heading) => registerHeading(id, heading)} tabIndex={-1}>
            {id}
          </h3>
        ))}
      </div>
    </>
  );
};

const renderHarness = () => {
  render(<Harness />);
  const content = screen.getByRole('region', { name: 'content' });
  Object.defineProperties(content, {
    clientHeight: { value: 300 },
    scrollHeight: { value: 1000 },
    scrollTo: { value: scrollTo },
  });
  vi.spyOn(content, 'getBoundingClientRect').mockReturnValue({ top: CONTENT_TOP } as DOMRect);
  SECTIONS.forEach((id, index) => {
    vi.spyOn(screen.getByRole('heading', { name: id }), 'getBoundingClientRect').mockImplementation(
      () => ({ top: CONTENT_TOP + HEADING_TOPS[index] - content.scrollTop }) as DOMRect,
    );
  });
  return content;
};

const scrollContent = (content: HTMLElement, top: number) => {
  content.scrollTop = top;
  fireEvent.scroll(content);
};

const selectSection = (id: ConnectSection) => fireEvent.click(screen.getByRole('button', { name: `go ${id}` }));

const getCurrent = () => screen.getByRole('status').textContent;

beforeEach(() => {
  scrollTo.mockClear();
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }));
});

describe('useSectionNavigation', () => {
  test('starts on the first section', () => {
    renderHarness();

    expect(getCurrent()).toBe(ConnectSection.Authentication);
  });

  test('follows the scroll position down to the last section at the bottom', () => {
    const content = renderHarness();

    scrollContent(content, 450);
    expect(getCurrent()).toBe(ConnectSection.ReadData);

    scrollContent(content, 700);
    expect(getCurrent()).toBe(ConnectSection.WriteData);
  });

  test('scrolls smoothly to the chosen section and focuses its heading', () => {
    const content = renderHarness();
    scrollContent(content, 100);

    selectSection(ConnectSection.ReadData);

    expect(scrollTo).toHaveBeenCalledWith({ top: 400, behavior: 'smooth' });
    expect(screen.getByRole('heading', { name: ConnectSection.ReadData })).toHaveFocus();
    expect(getCurrent()).toBe(ConnectSection.ReadData);
  });

  test('jumps without animation when the system asks for reduced motion', () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }));
    renderHarness();

    selectSection(ConnectSection.ReadData);

    expect(scrollTo).toHaveBeenCalledWith({ top: 400, behavior: 'instant' });
  });

  test('keeps the chosen section through the scroll it causes, even at the bottom', () => {
    const content = renderHarness();

    selectSection(ConnectSection.ReadData);
    scrollContent(content, 200);
    scrollContent(content, 700);

    expect(getCurrent()).toBe(ConnectSection.ReadData);
  });

  test.each([
    ['the wheel', (content: HTMLElement) => fireEvent.wheel(content)],
    ['touch', (content: HTMLElement) => fireEvent.touchMove(content)],
    ['a pointer press', (content: HTMLElement) => fireEvent.pointerDown(content)],
    ['a scrolling key', (content: HTMLElement) => fireEvent.keyDown(content, { key: 'PageDown' })],
  ])('follows the scroll position again once the user scrolls with %s', (_input, startScroll) => {
    const content = renderHarness();
    selectSection(ConnectSection.ReadData);

    startScroll(content);
    scrollContent(content, 700);

    expect(getCurrent()).toBe(ConnectSection.WriteData);
  });

  test('keeps the chosen section when an unrelated key is pressed', () => {
    const content = renderHarness();
    selectSection(ConnectSection.ReadData);

    fireEvent.keyDown(content, { key: 'a' });
    scrollContent(content, 700);

    expect(getCurrent()).toBe(ConnectSection.ReadData);
  });
});
