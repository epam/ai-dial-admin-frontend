import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ApplicationRoute } from '@/src/types/routes';

const recordedProps: Record<string, unknown>[] = [];

// The catalogue fetch happens inside the multiselect, and its trigger is a div with no accessible
// role, so it cannot be driven by a role or label query. Mocking the child (testing rules §4.5) and
// asserting the prop that decides the fetch proves the wiring without depending on ui-kit internals —
// and unlike a render-only assertion, it fails if the gate is removed.
vi.mock('@/src/components/Common/Multiselect/Multiselect', () => ({
  default: (props: Record<string, unknown>) => {
    recordedProps.push(props);
    return <div />;
  },
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const TopicsControl = (await import('@/src/components/BaseControls/Topics')).default;

const renderTopics = (view?: ApplicationRoute) => {
  render(<TopicsControl entity={{ topics: ['existing'] }} view={view} onChange={vi.fn()} />);
  return recordedProps[recordedProps.length - 1];
};

describe('TopicsControl :: no catalogue fetch', () => {
  beforeEach(() => {
    recordedProps.length = 0;
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  test('offers no catalogue on Assets > App Runners', () => {
    expect(renderTopics(ApplicationRoute.PlatformAppRunners).getItems).toBeUndefined();
  });

  test('offers no catalogue on Assets > Models', () => {
    expect(renderTopics(ApplicationRoute.PlatformModels).getItems).toBeUndefined();
  });

  test.each([ApplicationRoute.ApplicationRunners, ApplicationRoute.Models, undefined])(
    'offers no catalogue on %s',
    (view) => {
      expect(renderTopics(view).getItems).toBeUndefined();
    },
  );

  test('seeds the control from the resource so topics stay addable without a catalogue', () => {
    const props = renderTopics(ApplicationRoute.PlatformAppRunners);

    expect(props.selectedItems).toEqual(['existing']);
    expect(props.allItems).toEqual(['existing']);
    expect(props.addTitle).toBeDefined();
  });

  test.each([
    { view: ApplicationRoute.AssetsAliases, field: 'descriptionKeywords' },
    { view: ApplicationRoute.PlatformModels, field: 'descriptionKeywords' },
    { view: ApplicationRoute.PlatformInterceptors, field: 'descriptionKeywords' },
    { view: ApplicationRoute.AssetsApplications, field: 'description_keywords' },
    { view: ApplicationRoute.AssetsToolsets, field: 'description_keywords' },
    { view: ApplicationRoute.Models, field: 'topics' },
  ])('reads and updates $field for $view', ({ view, field }) => {
    const onChange = vi.fn();
    const entity = { topics: ['topic'], descriptionKeywords: ['camel'], description_keywords: ['snake'] };
    render(<TopicsControl entity={entity} view={view} onChange={onChange} />);
    const props = recordedProps[recordedProps.length - 1];

    expect(props.selectedItems).toEqual(entity[field as keyof typeof entity]);
    (props.onChangeItems as (items: string[]) => void)(['new']);
    expect(onChange).toHaveBeenCalledWith({ ...entity, [field]: ['new'] });
    (props.onChangeItems as (items: string[]) => void)([]);
    expect(onChange).toHaveBeenCalledWith({ ...entity, [field]: [] });
  });
});
