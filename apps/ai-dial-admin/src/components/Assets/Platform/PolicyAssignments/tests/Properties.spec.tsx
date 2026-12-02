import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import PolicyAssignmentProperties from '@/src/components/Assets/Platform/PolicyAssignments/Properties';
import { EntityFieldsI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { appContextMock } from '@/test-mocks/app-context';
import { ENTITY } from './entity';

const renderProperties = (entity: PolicyAssignmentEntity = ENTITY) => {
  const onChange = vi.fn();
  render(<PolicyAssignmentProperties entity={entity} onChange={onChange} />);
  return onChange;
};

const field = (key: string) => screen.getByRole('textbox', { name: new RegExp(key) });

describe('PolicyAssignmentProperties', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('shows the four fixed fields with their stored values', () => {
    renderProperties({
      ...ENTITY,
      source: 'jira',
      ticket: 'T-1',
      description: 'why',
      expiresAt: '2027-01-01T00:00:00Z',
    });

    expect(field(PolicyAssignmentsI18nKey.Source)).toHaveValue('jira');
    expect(field(PolicyAssignmentsI18nKey.Ticket)).toHaveValue('T-1');
    expect(field(EntityFieldsI18nKey.description)).toHaveValue('why');
    expect(field(PolicyAssignmentsI18nKey.ExpiresAt)).toHaveValue('2027-01-01T00:00:00Z');
  });

  test('writes an edited ticket into the entity', () => {
    const onChange = renderProperties();

    fireEvent.change(field(PolicyAssignmentsI18nKey.Ticket), { target: { value: 'T-2' } });

    expect(onChange).toHaveBeenCalledWith({ ...ENTITY, ticket: 'T-2' });
  });

  test('flags an expiry without an offset', () => {
    renderProperties({ ...ENTITY, expiresAt: '2027-01-01T00:00:00' });

    expect(screen.getByText(PolicyAssignmentsI18nKey.ExpiresAtInvalid)).toBeTruthy();
  });

  test('accepts an expiry with an offset', () => {
    renderProperties({ ...ENTITY, expiresAt: '2027-01-01T00:00:00+02:00' });

    expect(screen.queryByText(PolicyAssignmentsI18nKey.ExpiresAtInvalid)).toBeNull();
  });

  test('locks every field for a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderProperties();

    expect(field(PolicyAssignmentsI18nKey.Source)).toBeDisabled();
    expect(field(PolicyAssignmentsI18nKey.ExpiresAt)).toBeDisabled();
  });
});
