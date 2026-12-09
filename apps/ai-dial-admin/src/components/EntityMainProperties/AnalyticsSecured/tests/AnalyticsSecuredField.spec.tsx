import { appContextMock } from '@/test-mocks/app-context';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import AnalyticsSecuredField from '@/src/components/EntityMainProperties/AnalyticsSecured/AnalyticsSecuredField';
import { AnalyticsSecuredI18nKey } from '@/src/constants/i18n';

const onChange = vi.fn();

const renderField = (props: Partial<React.ComponentProps<typeof AnalyticsSecuredField>> = {}) =>
  render(<AnalyticsSecuredField hintKey={AnalyticsSecuredI18nKey.HintModel} onChange={onChange} {...props} />);

describe('AnalyticsSecured :: AnalyticsSecuredField', () => {
  beforeEach(() => {
    onChange.mockReset();
    appContextMock.set({ isReadOnlyAdmin: false });
    appContextMock.setFeatureFlags({ analyticsEnabled: true });
  });

  test('renders the switch named by the label, off by default', () => {
    renderField();

    expect(screen.getByRole('switch', { name: new RegExp(AnalyticsSecuredI18nKey.Label) })).not.toBeChecked();
  });

  test('shows the hint through the label info button', () => {
    renderField({ hintKey: AnalyticsSecuredI18nKey.HintAlias });

    expect(screen.getByRole('button', { name: AnalyticsSecuredI18nKey.HintAlias })).toBeInTheDocument();
  });

  test('reflects the stored value', () => {
    renderField({ isOn: true });

    expect(screen.getByRole('switch')).toBeChecked();
  });

  test('never calls onChange on render, so an untouched resource sends nothing', () => {
    renderField({ isOn: false });

    expect(onChange).not.toHaveBeenCalled();
  });

  test('calls onChange with the new value when toggled', () => {
    renderField();

    fireEvent.click(screen.getByRole('switch'));

    expect(onChange).toHaveBeenCalledWith(true);
  });

  test('calls onChange with false, not nothing, when turned off', () => {
    renderField({ isOn: true });

    fireEvent.click(screen.getByRole('switch'));

    expect(onChange).toHaveBeenCalledWith(false);
  });

  test('renders nothing when analytics is disabled', () => {
    appContextMock.setFeatureFlags({ analyticsEnabled: false });
    renderField();

    expect(screen.queryByRole('switch')).toBeNull();
  });

  test('is disabled for a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderField({ isOn: true });

    expect(screen.getByRole('switch')).toBeDisabled();
  });

  test('is disabled when the disabled prop is set', () => {
    renderField({ disabled: true });

    expect(screen.getByRole('switch')).toBeDisabled();
  });
});
