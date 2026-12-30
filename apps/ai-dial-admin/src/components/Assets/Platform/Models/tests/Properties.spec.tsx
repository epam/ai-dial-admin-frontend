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
  UpstreamEndpointsI18nKey,
} from '@/src/constants/i18n';
import { DeploymentInterfaceType } from '@/src/models/dial/interfaces';
import { DialModelResource, DialModelResourceType } from '@/src/models/dial/resource';
import ModelAssetProperties from '../Properties';

const baseAsset = {
  name: 'gpt-4',
  path: 'gpt-4',
  folderId: '',
} as DialModelResource;

const renderProperties = (asset: Partial<DialModelResource> = {}) =>
  render(<ModelAssetProperties asset={{ ...baseAsset, ...asset } as DialModelResource} onChange={vi.fn()} />);

/**
 * `Defaults` renders its title as `"<title>: <count>"` inside a heading, so the accessible name is
 * matched by prefix rather than equality.
 */
const defaultsHeading = (title: string) => screen.queryByRole('heading', { name: (name) => name.startsWith(title) });

describe('Model asset Properties :: web search affinity', () => {
  const getSwitch = () => screen.getByRole('switch', { name: new RegExp(EntityFieldsI18nKey.webSearchAffinity) });

  test.each([undefined, false, true])('displays the stored value %s', (webSearchAffinity) => {
    renderProperties({ webSearchAffinity });

    expect(getSwitch()).toHaveProperty('checked', webSearchAffinity === true);
    expect(screen.getByRole('button', { name: EntityFieldsI18nKey.webSearchAffinityHint })).toBeInTheDocument();
  });

  test('enables affinity without altering other model fields', async () => {
    const onChange = vi.fn();
    render(<ModelAssetProperties asset={baseAsset} onChange={onChange} />);

    await userEvent.click(getSwitch());

    expect(onChange).toHaveBeenCalledWith({ ...baseAsset, webSearchAffinity: true });
    expect(baseAsset).not.toHaveProperty('webSearchAffinity');
  });

  test('writes false when turned off and reflects a discarded edit', async () => {
    const onChange = vi.fn();
    const asset = { ...baseAsset, webSearchAffinity: true };
    const { rerender } = render(<ModelAssetProperties asset={asset} onChange={onChange} />);

    await userEvent.click(getSwitch());

    expect(onChange.mock.lastCall?.[0]).toEqual({ ...asset, webSearchAffinity: false });
    rerender(<ModelAssetProperties asset={onChange.mock.lastCall?.[0]} onChange={onChange} />);
    expect(getSwitch()).not.toBeChecked();
    rerender(<ModelAssetProperties asset={asset} onChange={onChange} />);
    expect(getSwitch()).toBeChecked();
  });

  test.each([undefined, false])('preserves %s on an unrelated edit', async (webSearchAffinity) => {
    const onChange = vi.fn();
    const asset = webSearchAffinity === undefined ? baseAsset : { ...baseAsset, webSearchAffinity };
    render(<ModelAssetProperties asset={asset} onChange={onChange} />);

    await userEvent.type(screen.getByRole('textbox', { name: EntityFieldsI18nKey.provider }), 'A');

    expect(onChange.mock.lastCall?.[0]).toEqual({ ...asset, provider: 'A' });
  });

  test('is disabled for a read-only administrator', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderProperties({ webSearchAffinity: true });

    expect(getSwitch()).toBeChecked();
    expect(getSwitch()).toBeDisabled();
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('validates a configured upstream even while its section is collapsed', () => {
    const asset = { ...baseAsset, webSearchAffinity: true, upstreams: [{ baseUrl: 'https://example.test' }] };
    const { rerender } = render(<ModelAssetProperties asset={asset} onChange={vi.fn()} />);

    expect(
      screen.getByRole('button', { name: `${UpstreamEndpointsI18nKey.Endpoints}: 1, ${ErrorI18nKey.Error}` }),
    ).toBeInTheDocument();

    expect(saveValidationMock.dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: 'upstream-id-0',
      isValid: false,
    });

    rerender(
      <ModelAssetProperties
        asset={{ ...asset, upstreams: [{ baseUrl: 'https://example.test', id: 'upstream' }] }}
        onChange={vi.fn()}
      />,
    );
    expect(saveValidationMock.dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: 'upstream-id-0',
      isValid: true,
    });
    expect(screen.getByRole('button', { name: `${UpstreamEndpointsI18nKey.Endpoints}: 1` })).toBeInTheDocument();
  });

  test('clears affinity ID validation when the final upstream is removed or affinity is disabled', () => {
    const asset = { ...baseAsset, webSearchAffinity: true, upstreams: [{ baseUrl: 'https://example.test' }] };
    const { rerender } = render(<ModelAssetProperties asset={asset} onChange={vi.fn()} />);
    expect(saveValidationMock.dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: 'upstream-id-0',
      isValid: false,
    });

    saveValidationMock.dispatch.mockClear();
    rerender(<ModelAssetProperties asset={{ ...asset, upstreams: [] }} onChange={vi.fn()} />);
    expect(saveValidationMock.dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: 'upstream-id-0',
      isValid: true,
    });

    rerender(<ModelAssetProperties asset={{ ...asset, webSearchAffinity: false }} onChange={vi.fn()} />);
    expect(saveValidationMock.dispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: 'upstream-id-0',
      isValid: true,
    });
  });
});

describe('Model asset Properties :: routing-critical fields', () => {
  test('Should render an endpoint field, so a model is routable without the JSON editor', () => {
    renderProperties();

    expect(screen.getByText(EntityFieldsI18nKey.endpoint)).toBeInTheDocument();
  });

  test('Should mark the endpoint as the fallback used only without an interface base URL', () => {
    renderProperties();

    expect(screen.getByText(EntityFieldsI18nKey.endpointLegacyCaption)).toBeInTheDocument();
  });

  test('Should render the upstream endpoints editor', () => {
    renderProperties({ upstreams: [{ endpoint: 'http://upstream-one' }] });

    expect(screen.getByDisplayValue('http://upstream-one')).toBeInTheDocument();
  });

  test('Should render the override name control', () => {
    renderProperties({ overrideName: 'upstream-facing-name' });

    expect(screen.getByDisplayValue('upstream-facing-name')).toBeInTheDocument();
  });

  test('Should offer no source selector, since a Core model resource carries no source', () => {
    renderProperties();

    expect(screen.queryByText(EntityFieldsI18nKey.$type)).not.toBeInTheDocument();
  });

  test('Should render an entity-level base_url field', () => {
    renderProperties({ baseUrl: 'http://model-base' });

    expect(screen.getByText(EntityFieldsI18nKey.baseUrl)).toBeInTheDocument();
    expect(screen.getByDisplayValue('http://model-base')).toBeInTheDocument();
  });

  test('Should render a default headers editor', () => {
    renderProperties({ defaultHeaders: { 'x-dial-custom-header': 'foo-bar' } });

    expect(screen.getByText(EntityFieldsI18nKey.defaultHeaders)).toBeInTheDocument();
  });
});

describe('Model asset Properties :: plugin base URL', () => {
  test('writes a selected plugin to the existing model baseUrl field', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ModelAssetProperties asset={baseAsset} plugins={{ options: ['example'] }} onChange={onChange} />);

    await user.click(screen.getByRole('radio', { name: BasicI18nKey.Plugin }));
    await user.click(screen.getByRole('combobox', { name: BasicI18nKey.Plugin }));
    await user.click(screen.getByRole('option', { name: 'dial-plugin://example' }));

    expect(onChange).toHaveBeenLastCalledWith({ ...baseAsset, baseUrl: 'dial-plugin://example' });
  });

  test('retains a missing saved plugin reference and its suffix when editing another property', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const asset = { ...baseAsset, baseUrl: 'dial-plugin://missing/v2' };
    render(<ModelAssetProperties asset={asset} plugins={{ options: ['example'] }} onChange={onChange} />);

    expect(screen.getByRole('radio', { name: BasicI18nKey.Plugin })).toBeChecked();
    expect(screen.getByText('dial-plugin://missing')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: EntityFieldsI18nKey.provider }), 'G');
    expect(onChange).toHaveBeenLastCalledWith({ ...asset, provider: 'G' });
  });
});

describe('Model asset Properties :: identity fields', () => {
  test('Should show the bare deployment id callers invoke, since Core keys models by short name', () => {
    renderProperties({ name: 'gpt-4' });

    expect(screen.getByText('gpt-4')).toBeInTheDocument();
  });

  test('Should render an optional display version field', () => {
    renderProperties({ displayVersion: '1.2.3' });

    expect(screen.getByDisplayValue('1.2.3')).toBeInTheDocument();
  });

  // Asserted on the control's own optionality rather than on the absence of the entity-surface error
  // strings: those come from `EntityMainProperties/Properties/utils.ts`, which this tree never renders,
  // so no reachable prop combination could have produced them.
  test('Should not require a display version, since Core enforces no display identity', () => {
    renderProperties({ displayName: 'Shared Display Name' });

    // The control marks a required field by adding a visually hidden "(required)" to its label, so the bare label is the
    // assertion — flip `optional` off and the required variant renders instead.
    expect(screen.getByText(EntityFieldsI18nKey.displayVersion)).toBeInTheDocument();
    expect(
      screen.queryByRole('textbox', { name: `${EntityFieldsI18nKey.displayVersion}(required)` }),
    ).not.toBeInTheDocument();
  });
});

describe('Model asset Properties :: embedding dimensions gating', () => {
  test('Should show embedding dimensions for an embedding model', () => {
    renderProperties({ type: DialModelResourceType.Embedding });

    expect(screen.getByText(EntityFieldsI18nKey.embeddingDimensions)).toBeInTheDocument();
  });

  test.each([DialModelResourceType.Chat, DialModelResourceType.Completion])(
    'Should hide embedding dimensions for a %s model',
    (type) => {
      renderProperties({ type });

      expect(screen.queryByText(EntityFieldsI18nKey.embeddingDimensions)).not.toBeInTheDocument();
    },
  );
});

describe('Model asset Properties :: responses defaults gating', () => {
  test('Should show responses defaults when an openaiResponses base URL is declared', () => {
    renderProperties({
      interfaces: { [DeploymentInterfaceType.OpenAIResponses]: { base_url: 'http://core/responses' } },
    });

    expect(defaultsHeading(EntityFieldsI18nKey.responsesDefaults)).toBeInTheDocument();
  });

  test('Should show responses defaults on the legacy responses endpoint alone', () => {
    renderProperties({ responsesEndpoint: 'http://core/v1/responses' });

    expect(defaultsHeading(EntityFieldsI18nKey.responsesDefaults)).toBeInTheDocument();
  });

  test('Should hide responses defaults when the model cannot serve Responses', () => {
    renderProperties();

    expect(defaultsHeading(EntityFieldsI18nKey.responsesDefaults)).not.toBeInTheDocument();
  });

  test('Should always show completion defaults, which are not gated', () => {
    renderProperties();

    expect(defaultsHeading(EntityFieldsI18nKey.completionDefaults)).toBeInTheDocument();
  });
});

describe('Model asset Properties :: interface base URL fallback', () => {
  const ifaceBaseUrlInput = () => screen.getAllByRole('textbox', { name: BasicI18nKey.URL })[1];
  const ifaceLabel = () => screen.getByText(InterfacesI18nKey.BaseUrl).parentElement;

  test('Should not mark an empty interface base_url required while the entity base_url is set', () => {
    renderProperties({
      baseUrl: 'http://model-base',
      interfaces: { [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: '' } },
    });

    expect(ifaceBaseUrlInput()).toBeInTheDocument();
    expect(ifaceLabel()).not.toHaveTextContent('(required)');
  });

  test('Should mark an empty interface base_url required while the entity base_url is empty', () => {
    renderProperties({
      interfaces: { [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: '' } },
    });

    expect(ifaceLabel()).toHaveTextContent('(required)');
  });

  test('Should show no required error for an emptied interface base_url while the entity base_url is set', async () => {
    const user = userEvent.setup();
    renderProperties({
      baseUrl: 'http://model-base',
      interfaces: { [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: 'http://iface-base' } },
    });

    await user.clear(ifaceBaseUrlInput());

    expect(screen.queryByText(ErrorI18nKey.RequiredField)).not.toBeInTheDocument();
  });

  test('Should omit an emptied interface base_url from the change payload while keeping the entry and its defaults', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ModelAssetProperties
        asset={
          {
            ...baseAsset,
            baseUrl: 'http://model-base',
            interfaces: {
              [DeploymentInterfaceType.OpenAIChatCompletions]: {
                base_url: 'http://iface-base',
                defaults: { temperature: 1 },
              },
            },
          } as DialModelResource
        }
        onChange={onChange}
      />,
    );

    await user.clear(ifaceBaseUrlInput());

    const [updatedAsset] = onChange.mock.calls[onChange.mock.calls.length - 1];
    const updatedInterface = updatedAsset.interfaces[DeploymentInterfaceType.OpenAIChatCompletions];
    expect(updatedInterface.base_url).toBeUndefined();
    expect(updatedInterface.defaults).toEqual({ temperature: 1 });
  });
});

describe('Model asset Properties :: provider and lifecycle dates', () => {
  const providerInput = () => screen.getByRole('textbox', { name: EntityFieldsI18nKey.provider });

  test('Should show the stored provider and dates', () => {
    renderProperties({ provider: 'Azure', deprecationDate: '2027-06-30', endOfService: '2027-12-31' });

    expect(providerInput()).toHaveValue('Azure');
    expect(screen.getByText(/30 Jun 2027/)).toBeInTheDocument();
    expect(screen.getByText(/31 Dec 2027/)).toBeInTheDocument();
  });

  test('Should write a typed provider onto the resource', async () => {
    const onChange = vi.fn();
    render(<ModelAssetProperties asset={baseAsset} onChange={onChange} />);

    await userEvent.type(providerInput(), 'G');

    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ provider: 'G' }));
  });

  test('Should drop the provider key when it is emptied', async () => {
    const onChange = vi.fn();
    render(<ModelAssetProperties asset={{ ...baseAsset, provider: 'Azure' }} onChange={onChange} />);

    await userEvent.clear(providerInput());

    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ provider: undefined }));
  });

  test('Should remove a date from the resource when its clear button is used', async () => {
    const onChange = vi.fn();
    render(<ModelAssetProperties asset={{ ...baseAsset, endOfService: '2027-12-31' }} onChange={onChange} />);

    await userEvent.click(
      screen.getByRole('button', { name: `${ButtonsI18nKey.Clear} ${EntityFieldsI18nKey.endOfService}` }),
    );

    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ endOfService: undefined }));
  });

  test('Should offer no clear button on an untouched model', () => {
    renderProperties();

    expect(screen.queryByRole('button', { name: new RegExp(`^${ButtonsI18nKey.Clear} `) })).not.toBeInTheDocument();
  });

  test('Should disable all three fields for a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderProperties({ provider: 'Azure', deprecationDate: '2027-06-30' });

    expect(providerInput()).toBeDisabled();
    expect(
      screen.getByRole('button', { name: `${ButtonsI18nKey.Clear} ${EntityFieldsI18nKey.deprecationDate}` }),
    ).toBeDisabled();

    appContextMock.set({ isReadOnlyAdmin: false });
  });
});

describe('Model asset Properties :: analytics secured', () => {
  const renderWithSpy = (asset: Partial<DialModelResource> = {}) => {
    const onChange = vi.fn();
    render(<ModelAssetProperties asset={{ ...baseAsset, ...asset } as DialModelResource} onChange={onChange} />);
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

  test('Should show the switch off for a model without the field', () => {
    renderProperties();

    expect(getSwitch()).not.toBeChecked();
  });

  test('Should describe the flag through the label info button', () => {
    renderProperties();

    expect(screen.getByRole('button', { name: AnalyticsSecuredI18nKey.HintModel })).toBeInTheDocument();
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
