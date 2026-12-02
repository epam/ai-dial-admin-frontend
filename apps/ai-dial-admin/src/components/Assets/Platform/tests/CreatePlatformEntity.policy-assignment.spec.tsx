import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import CreatePlatformEntity from '@/src/components/Assets/Platform/CreatePlatformEntity';
import { ButtonsI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';
import { ApplicationRoute } from '@/src/types/routes';

vi.unmock('@/src/context/SaveValidationContext');

vi.mock('@/src/app/[lang]/platform-policy-assignments/actions');
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-model-names', () => ({
  useModelNames: () => ({ names: [], isLoading: false }),
}));

describe('CreatePlatformEntity — policy assignment', () => {
  const renderCreate = (names: string[] = []) =>
    render(
      <SaveValidationContextProvider>
        <CreatePlatformEntity
          view={ApplicationRoute.PlatformPolicyAssignments}
          isOpen
          names={names}
          onClose={vi.fn()}
        />
      </SaveValidationContextProvider>,
    );

  test('opens the single-step assignment form with a blank, editable cost object', () => {
    renderCreate();

    const costObject = screen.getByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) });
    expect(costObject).toHaveValue('');
    expect(costObject).toBeEnabled();
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Next })).toBeDisabled();
  });

  test('asks for the limit and subject on the same step, because the policy is created with the assignment', () => {
    renderCreate();

    expect(screen.getByText(PolicyAssignmentsI18nKey.Limit)).toBeTruthy();
    expect(screen.getByText(PolicyAssignmentsI18nKey.Subject)).toBeTruthy();
  });
});
