import { describe, test, expect } from 'vitest';

import { editorOptions } from '@/src/constants/editor';

describe('editorOptions', () => {
  test('disables sticky scrolling by default', () => {
    expect(editorOptions.stickyScroll).toEqual({ enabled: false });
  });
});
