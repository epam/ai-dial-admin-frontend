import { saveValidationMock } from '@/test-mocks/save-validation';
import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import PolicyJsonErrors from '@/src/components/Assets/Platform/PolicyJson/PolicyJsonErrors';
import { PolicyJsonI18nKey } from '@/src/constants/i18n';
import { PolicyJsonError } from '@/src/models/dial/policy-json';

describe('PolicyJsonErrors', () => {
  test('renders one message per error', () => {
    render(<PolicyJsonErrors errors={[PolicyJsonError.MissingPolicy, PolicyJsonError.InvalidPriority]} />);

    expect(screen.getByText(PolicyJsonI18nKey.MissingPolicy)).toBeTruthy();
    expect(screen.getByText(PolicyJsonI18nKey.InvalidPriority)).toBeTruthy();
  });

  test('leaves malformed JSON to the editor', () => {
    const { container } = render(<PolicyJsonErrors errors={[PolicyJsonError.NotJson]} />);

    expect(container.textContent).toBe('');
  });

  test('renders nothing for a valid document', () => {
    const { container } = render(<PolicyJsonErrors errors={[]} />);

    expect(container.textContent).toBe('');
  });

  test('says that values are invalid when the form checks fail on a well-formed document', () => {
    saveValidationMock.set({ isValid: false });

    render(<PolicyJsonErrors errors={[]} />);

    expect(screen.getByText(PolicyJsonI18nKey.ValuesInvalid)).toBeTruthy();
  });
});
