import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { ProjectI18nKey } from '@/src/constants/i18n';
import ContextFilesPicker from '../ContextFilesPicker';

vi.mock('@/src/components/Common/StoredFilesPicker/StoredFilesPicker', () => ({
  default: ({ header, errorMessage, isOpen }: { header: string; errorMessage: string; isOpen: boolean }) =>
    isOpen ? (
      <div>
        <span>{header}</span>
        <span>{errorMessage}</span>
      </div>
    ) : null,
}));

describe('ContextFilesPicker', () => {
  test('gives the shared picker the project labels', () => {
    render(<ContextFilesPicker isOpen onClose={vi.fn()} onPick={vi.fn()} />);

    expect(screen.getByText(ProjectI18nKey.SelectFiles)).toBeTruthy();
    expect(screen.getByText(ProjectI18nKey.PickFilesError)).toBeTruthy();
  });

  test('renders nothing while closed', () => {
    render(<ContextFilesPicker isOpen={false} onClose={vi.fn()} onPick={vi.fn()} />);

    expect(screen.queryByText(ProjectI18nKey.SelectFiles)).toBeNull();
  });
});
