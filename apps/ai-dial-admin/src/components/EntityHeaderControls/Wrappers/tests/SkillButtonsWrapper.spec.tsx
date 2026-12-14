import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import SkillButtonsWrapper from '@/src/components/EntityHeaderControls/Wrappers/SkillButtonsWrapper';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import { ApplicationRoute } from '@/src/types/routes';
import { appContextMock } from '@/test-mocks/app-context';

describe('SkillButtonsWrapper', () => {
  test('keeps save available in the mobile action bar', async () => {
    vi.stubGlobal('innerWidth', 800);
    const onSave = vi.fn();
    const user = userEvent.setup();
    render(
      <SkillButtonsWrapper
        view={ApplicationRoute.Skills}
        entity={{} as never}
        isChanged
        onDiscard={vi.fn()}
        onSave={onSave}
        onRemove={vi.fn()}
      />,
    );

    const save = screen.getByRole('button', { name: ButtonsI18nKey.Save });
    expect(save.closest('.fixed')).toHaveClass('bottom-0');
    await user.click(save);
    expect(onSave).toHaveBeenCalledOnce();
  });

  test('hides editing actions for a read-only administrator', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    render(
      <SkillButtonsWrapper
        view={ApplicationRoute.Skills}
        entity={{} as never}
        isChanged
        onDiscard={vi.fn()}
        onSave={vi.fn()}
        onRemove={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Save })).toBeNull();
  });
});
