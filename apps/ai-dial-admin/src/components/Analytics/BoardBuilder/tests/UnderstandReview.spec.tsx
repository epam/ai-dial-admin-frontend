import { render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { UNDERSTAND_FIXTURE } from '@/src/components/Analytics/BoardBuilder/tests/fixtures';
import UnderstandReview from '@/src/components/Analytics/BoardBuilder/Understand/UnderstandReview';
import { BoardBuilderI18nKey } from '@/src/constants/i18n';

describe('UnderstandReview', () => {
  test('shows how the question was read, the board and the key facts', () => {
    render(<UnderstandReview result={UNDERSTAND_FIXTURE} />);

    expect(screen.getByText('What drives LLM costs?')).toBeTruthy();
    expect(screen.getByText('LLM costs')).toBeTruthy();
    expect(screen.getByText('Last 7 days')).toBeTruthy();
    expect(screen.getByRole('region', { name: BoardBuilderI18nKey.KeyFacts })).toBeTruthy();
  });

  test('lists the four board forms and marks the picked one as current', () => {
    render(<UnderstandReview result={UNDERSTAND_FIXTURE} />);
    const forms = within(screen.getByRole('list', { name: BoardBuilderI18nKey.BoardForm })).getAllByRole('listitem');

    expect(forms).toHaveLength(4);
    expect(forms.filter((item) => item.getAttribute('aria-current') === 'true')).toEqual([
      screen.getByText(BoardBuilderI18nKey.FormDrivers).closest('li'),
    ]);
  });
});
