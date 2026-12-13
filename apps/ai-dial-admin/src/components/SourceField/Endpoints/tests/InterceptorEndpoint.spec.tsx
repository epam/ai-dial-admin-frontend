import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { EntityFieldsI18nKey, InterfacesI18nKey } from '@/src/constants/i18n';
import { DialInterceptor } from '@/src/models/dial/interceptor';
import InterceptorEndpoint from '../InterceptorEndpoint';

describe('InterceptorEndpoint', () => {
  test('retains the entity interceptor completion endpoint without an interfaces editor', () => {
    render(
      <InterceptorEndpoint entity={{ endpoint: 'https://guard.example/chat' } as DialInterceptor} onChange={vi.fn()} />,
    );

    expect(screen.getByRole('textbox', { name: new RegExp(EntityFieldsI18nKey.completionEndpoint) })).toHaveValue(
      'https://guard.example/chat',
    );
    expect(screen.queryByText(InterfacesI18nKey.Interfaces)).toBeNull();
  });
});
