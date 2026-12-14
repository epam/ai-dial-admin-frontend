import { appContextMock } from '@/test-mocks/app-context';
import { saveValidationMock } from '@/test-mocks/save-validation';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  AnalyticsSecuredI18nKey,
  BasicI18nKey,
  ButtonsI18nKey,
  EntityFieldsI18nKey,
  ErrorI18nKey,
  InterfacesI18nKey,
} from '@/src/constants/i18n';
import { ValidationActionType } from '@/src/context/SaveValidationContext';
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

  test('offers only Chat, Responses, and Anthropic interceptor interfaces', async () => {
    renderProperties();

    await userEvent.click(screen.getByRole('button', { name: ButtonsI18nKey.AddInterface }));
    await userEvent.click(screen.getByRole('combobox', { name: InterfacesI18nKey.SelectType }));

    expect(screen.getByRole('option', { name: InterfacesI18nKey.OpenAIChatCompletions })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: InterfacesI18nKey.OpenAIResponses })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: InterfacesI18nKey.AnthropicMessages })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: InterfacesI18nKey.OpenAIEmbeddings })).toBeNull();
  });

  test('offers interceptor-target plugins for the shared base URL', async () => {
    const onChange = vi.fn();
    render(
      <InterceptorAssetProperties
        asset={baseAsset}
        plugins={{ options: ['guard', 'model'], targetsByName: { guard: ['interceptor'], model: ['model'] } }}
        onChange={onChange}
      />,
    );

    await userEvent.click(screen.getByRole('radio', { name: BasicI18nKey.Plugin }));
    await userEvent.click(screen.getByRole('combobox', { name: BasicI18nKey.Plugin }));
    expect(screen.getByRole('option', { name: 'dial-plugin://guard' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'dial-plugin://model' })).toBeNull();
    await userEvent.click(screen.getByRole('option', { name: 'dial-plugin://guard' }));
    expect(onChange).toHaveBeenLastCalledWith({ ...baseAsset, baseUrl: 'dial-plugin://guard' });
  });

  test('renders the saved legacy Responses endpoint', () => {
    renderProperties({ responsesEndpoint: 'https://guard.example/v1/responses' });

    expect(screen.getByRole('textbox', { name: EntityFieldsI18nKey.responsesEndpoint })).toHaveValue(
      'https://guard.example/v1/responses',
    );
  });

  test('writes a Responses endpoint without changing the legacy chat endpoint', async () => {
    const onChange = vi.fn();
    const asset = { ...baseAsset, endpoint: 'https://guard.example/chat' };
    render(<InterceptorAssetProperties asset={asset} onChange={onChange} />);

    await userEvent.click(screen.getByRole('textbox', { name: EntityFieldsI18nKey.responsesEndpoint }));
    await userEvent.paste('https://guard.example/responses');

    expect(onChange).toHaveBeenLastCalledWith({ ...asset, responsesEndpoint: 'https://guard.example/responses' });
  });

  test.each([
    [EntityFieldsI18nKey.endpoint, 'endpoint'],
    [EntityFieldsI18nKey.responsesEndpoint, 'responsesEndpoint'],
  ])('rejects a plugin URL in legacy field %s', async (label, field) => {
    renderProperties();

    await userEvent.click(screen.getByRole('textbox', { name: label }));
    await userEvent.paste('dial-plugin://guard');

    expect(screen.getByText(ErrorI18nKey.UrlField)).toBeInTheDocument();
    expect(saveValidationMock.dispatch).toHaveBeenCalledWith({
      type: ValidationActionType.SetField,
      field,
      isValid: false,
    });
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

  test('Should write false, not drop the field, when turned off', async () => {
    const onChange = renderWithSpy({ analyticsSecured: true });

    await userEvent.click(getSwitch());

    expect(onChange.mock.calls[0][0].analyticsSecured).toBe(false);
  });

  test('Should disable the switch for a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderProperties({ analyticsSecured: true });

    expect(getSwitch()).toBeDisabled();
    appContextMock.set({ isReadOnlyAdmin: false });
  });
});
