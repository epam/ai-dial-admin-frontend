import { appContextMock } from '@/test-mocks/app-context';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { AnalyticsSecuredI18nKey, EntityFieldsI18nKey } from '@/src/constants/i18n';
import { DialInterceptorResource } from '@/src/models/dial/resource';
import InterceptorAssetProperties from '../Properties';

const baseAsset = {
  name: 'redactor',
  path: 'redactor',
  folderId: '',
} as DialInterceptorResource;

const renderProperties = (asset: Partial<DialInterceptorResource> = {}) =>
  render(<InterceptorAssetProperties asset={{ ...baseAsset, ...asset }} onChange={vi.fn()} />);

describe('Interceptor asset Properties', () => {
  test('Should render an endpoint field, so an interceptor is routable without the JSON editor', () => {
    renderProperties();

    expect(screen.getByText(EntityFieldsI18nKey.endpoint)).toBeInTheDocument();
  });

  test('Should render the override name control', () => {
    renderProperties({ overrideName: 'upstream-facing-name' });

    expect(screen.getByDisplayValue('upstream-facing-name')).toBeInTheDocument();
  });

  test('Should render the display name with the given value', () => {
    renderProperties({ displayName: 'Redactor' });

    expect(screen.getByDisplayValue('Redactor')).toBeInTheDocument();
  });

  test('Should render the topics control', () => {
    renderProperties();

    expect(screen.getByText(EntityFieldsI18nKey.topics)).toBeInTheDocument();
  });

  test('Should render the forward-auth-token control', () => {
    renderProperties();

    expect(screen.getByText(EntityFieldsI18nKey.forwardAuthToken)).toBeInTheDocument();
  });

  test('Should offer no source selector, since a Core interceptor resource carries no source', () => {
    renderProperties();

    expect(screen.queryByText(EntityFieldsI18nKey.$type)).not.toBeInTheDocument();
  });
});

describe('Interceptor asset Properties :: analytics secured', () => {
  const renderWithSpy = (asset: Partial<DialInterceptorResource> = {}) => {
    const onChange = vi.fn();
    render(<InterceptorAssetProperties asset={{ ...baseAsset, ...asset }} onChange={onChange} />);
    return onChange;
  };
  const getSwitch = () => screen.getByRole('switch', { name: new RegExp(AnalyticsSecuredI18nKey.Label) });

  beforeEach(() => {
    appContextMock.setFeatureFlags({ analyticsEnabled: true });
  });

  test('Should be hidden when analytics is disabled', () => {
    appContextMock.setFeatureFlags({ analyticsEnabled: false });
    renderProperties();

    expect(screen.queryByRole('switch', { name: new RegExp(AnalyticsSecuredI18nKey.Label) })).toBeNull();
  });

  test('Should show the switch off for an interceptor without the field', () => {
    renderProperties();

    expect(getSwitch()).not.toBeChecked();
  });

  test('Should describe that fronted deployments are secured', () => {
    renderProperties();

    expect(screen.getByRole('button', { name: AnalyticsSecuredI18nKey.HintInterceptor })).toBeInTheDocument();
  });

  test('Should write analyticsSecured true when turned on', async () => {
    const onChange = renderWithSpy();

    await userEvent.click(getSwitch());

    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ analyticsSecured: true }));
  });

  test('Should drop the field, not write false, when turned off', async () => {
    const onChange = renderWithSpy({ analyticsSecured: true });

    await userEvent.click(getSwitch());

    expect(onChange.mock.calls[0][0].analyticsSecured).toBeUndefined();
  });

  test('Should disable the switch for a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderProperties({ analyticsSecured: true });

    expect(getSwitch()).toBeDisabled();
    appContextMock.set({ isReadOnlyAdmin: false });
  });
});
