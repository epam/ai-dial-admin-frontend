import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { KeysI18nKey, EntityPlaceholdersI18nKey } from '@/src/constants/i18n';
import { ValidationActionType } from '@/src/context/SaveValidationContext';
import { DialKeyResource } from '@/src/models/dial/resource';
import { SpendingLimitMode } from '@/src/models/system-properties';
import { saveValidationMock } from '@/test-mocks/save-validation';
import KeyAssetView from '../View';

vi.mock('@/src/components/EntityHeaderControls/SimpleHeader', () => ({
  default: ({ onDiscard, isChanged }: { onDiscard: () => void; isChanged: boolean }) => (
    <>
      <span>{isChanged ? 'changed' : 'unchanged'}</span>
      <button onClick={onDiscard}>Discard</button>
    </>
  ),
}));

const renderView = (allowedIpAddressRanges?: string[]) =>
  render(
    <KeyAssetView
      etag={'etag'}
      originalKey={{ name: 'key', path: 'key', folderId: '', allowedIpAddressRanges } as DialKeyResource}
      roles={[]}
      budgetOptions={{ mode: SpendingLimitMode.Off }}
    />,
  );

describe('IP access restriction discard', () => {
  test.each([KeysI18nKey.BlockAllRestriction, KeysI18nKey.RangesRestriction])(
    'restores allow all after selecting %s',
    async (changedMode) => {
      const user = userEvent.setup();
      renderView();

      await user.click(screen.getByLabelText(changedMode));
      saveValidationMock.dispatch.mockClear();
      await user.click(screen.getByRole('button', { name: 'Discard' }));

      expect(screen.getByLabelText(KeysI18nKey.AllowAllRestriction)).toBeChecked();
      expect(screen.getByText('unchanged')).toBeInTheDocument();
      expect(saveValidationMock.dispatch).toHaveBeenCalledWith({
        type: ValidationActionType.SetField,
        field: 'ipRanges',
        isValid: true,
      });
    },
  );

  test('restores block all after selecting allow all', async () => {
    const user = userEvent.setup();
    renderView([]);

    await user.click(screen.getByLabelText(KeysI18nKey.AllowAllRestriction));
    await user.click(screen.getByRole('button', { name: 'Discard' }));

    expect(screen.getByLabelText(KeysI18nKey.BlockAllRestriction)).toBeChecked();
    expect(screen.getByText('unchanged')).toBeInTheDocument();
  });

  test('restores saved ranges after changing the restriction mode', async () => {
    const user = userEvent.setup();
    renderView(['192.168.1.0/24']);

    await user.click(screen.getByLabelText(KeysI18nKey.BlockAllRestriction));
    await user.click(screen.getByRole('button', { name: 'Discard' }));

    expect(screen.getByLabelText(KeysI18nKey.RangesRestriction)).toBeChecked();
    expect(screen.getByPlaceholderText(EntityPlaceholdersI18nKey.IpRange)).toHaveValue('192.168.1.0');
    expect(screen.getByText('unchanged')).toBeInTheDocument();
  });

  test('restores the saved ranges after editing and discarding', async () => {
    const user = userEvent.setup();
    renderView(['192.168.1.0/24']);

    const ip = screen.getByPlaceholderText(EntityPlaceholdersI18nKey.IpRange);
    await user.clear(ip);
    saveValidationMock.dispatch.mockClear();
    await user.click(screen.getByRole('button', { name: 'Discard' }));

    expect(screen.getByLabelText(KeysI18nKey.RangesRestriction)).toBeChecked();
    expect(screen.getByPlaceholderText(EntityPlaceholdersI18nKey.IpRange)).toHaveValue('192.168.1.0');
    expect(screen.getByText('unchanged')).toBeInTheDocument();
    expect(saveValidationMock.dispatch).toHaveBeenCalledWith({
      type: ValidationActionType.SetField,
      field: 'ipRanges',
      isValid: true,
    });
  });
});
