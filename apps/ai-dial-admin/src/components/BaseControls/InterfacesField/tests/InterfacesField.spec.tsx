import { saveValidationMock } from '@/test-mocks/save-validation';
import { useState } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { dispatch: saveValidationDispatch } = saveValidationMock;

import { hasInvalidCustomTranslatorUrl } from '@/src/components/BaseControls/InterfacesField/utils';
import InterfacesField from '@/src/components/BaseControls/InterfacesField/InterfacesField';
import { BaseUrlInterfaceValue } from '@/src/components/BaseControls/InterfacesField/models';
import { BasicI18nKey, EntityFieldsI18nKey, ErrorI18nKey, InterfacesI18nKey } from '@/src/constants/i18n';
import { INTERCEPTOR_INTERFACE_TYPES } from '@/src/constants/deployment-interfaces';
import {
  DeploymentInterfaceType,
  InterfaceFieldVariant,
  InterfaceMode,
  TranslatorReference,
} from '@/src/models/dial/interfaces';
import { PluginTarget } from '@/src/models/dial/plugin-provider';
import { ApplicationRoute } from '@/src/types/routes';

describe('hasInvalidCustomTranslatorUrl', () => {
  const t = (key: string) => key;
  const out = DeploymentInterfaceType.OpenAIResponses;

  test.each([
    { baseUrl: '', isInvalid: false },
    { baseUrl: 'https://example.com', isInvalid: false },
    { baseUrl: 'dial-plugin://example', isInvalid: false },
    { baseUrl: 'dial-plugin://', isInvalid: true },
    { baseUrl: 'invalid', isInvalid: true },
  ])('validates the optional inline URL $baseUrl', ({ baseUrl, isInvalid }) => {
    expect(
      hasInvalidCustomTranslatorUrl({ chat: { mode: InterfaceMode.Translator, translator: { baseUrl, out } } }, t),
    ).toBe(isInvalid);
  });

  test('ignores absent, named and passthrough translators', () => {
    expect(hasInvalidCustomTranslatorUrl(undefined, t)).toBe(false);
    expect(hasInvalidCustomTranslatorUrl({ chat: { mode: InterfaceMode.Translator, translator: 'name' } }, t)).toBe(
      false,
    );
    expect(
      hasInvalidCustomTranslatorUrl(
        { chat: { mode: InterfaceMode.Passthrough, translator: { baseUrl: 'invalid', out } } },
        t,
      ),
    ).toBe(false);
  });
});

type InterfaceValue = {
  baseUrl?: string;
  base_url?: string;
  endpoint?: string;
  mode?: InterfaceMode;
  translator?: TranslatorReference;
};

const ControlledInterfacesField = ({ initialInterfaces }: { initialInterfaces: Record<string, InterfaceValue> }) => {
  const [interfaces, setInterfaces] = useState(initialInterfaces);
  return <InterfacesField interfaces={interfaces} onChangeInterfaces={setInterfaces} allowedTypes={SINGLE_TYPE} />;
};

const ControlledAssetInterfacesField = ({
  initialInterfaces,
  translators = [],
  plugins,
}: {
  initialInterfaces: Record<string, InterfaceValue>;
  translators?: { name: string }[];
  plugins?: { options: string[] };
}) => {
  const [interfaces, setInterfaces] = useState(initialInterfaces);
  return (
    <InterfacesField
      interfaces={interfaces}
      onChangeInterfaces={setInterfaces}
      allowedTypes={SINGLE_TYPE}
      translators={translators as any}
      plugins={plugins}
      isAsset
    />
  );
};

vi.mock('@epam/ai-dial-ui-kit', async () => {
  const actual = await vi.importActual<Record<string, unknown>>('@epam/ai-dial-ui-kit');
  return {
    ...actual,
    Select: ({ id, options, onChange, placeholder, caption, disabled }: any) => (
      <>
        <select
          aria-label={placeholder ?? id}
          onChange={(e) => onChange(e.target.value)}
          defaultValue=""
          disabled={disabled}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options?.map((o: any) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {caption && <span>{caption}</span>}
      </>
    ),
  };
});

describe('InterfacesField — platform interceptor modes', () => {
  const anthropic = DeploymentInterfaceType.AnthropicMessages;

  test('offers only passthrough for a new Anthropic interface', () => {
    render(
      <InterfacesField
        interfaces={{ [anthropic]: {} }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={INTERCEPTOR_INTERFACE_TYPES}
        view={ApplicationRoute.PlatformInterceptors}
        entityBaseUrl="https://guard.example"
        isAsset
      />,
    );

    const select = screen.getByRole('combobox', { name: `interface-${anthropic}-mode` });
    expect(select.querySelector(`option[value="${InterfaceMode.Passthrough}"]`)).toBeInTheDocument();
    expect(select.querySelector(`option[value="${InterfaceMode.Translator}"]`)).toBeNull();
    expect(screen.queryByText(ErrorI18nKey.RequiredField)).toBeNull();
  });

  test('warns without rewriting an existing translated Anthropic interface', () => {
    const onChangeInterfaces = vi.fn();
    const interfaces = { [anthropic]: { mode: InterfaceMode.Translator, translator: 'existing' } };
    render(
      <InterfacesField
        interfaces={interfaces}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={INTERCEPTOR_INTERFACE_TYPES}
        view={ApplicationRoute.PlatformInterceptors}
        isAsset
      />,
    );

    expect(screen.getByText(InterfacesI18nKey.SkippedAnthropicTranslator)).toBeInTheDocument();
    expect(onChangeInterfaces).not.toHaveBeenCalled();
  });

  test('retains and warns about an unavailable named translator', () => {
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{
          [DeploymentInterfaceType.OpenAIResponses]: { mode: InterfaceMode.Translator, translator: 'missing' },
        }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={INTERCEPTOR_INTERFACE_TYPES}
        view={ApplicationRoute.PlatformInterceptors}
        isAsset
      />,
    );

    expect(screen.getByRole('option', { name: 'missing' })).toBeInTheDocument();
    expect(screen.getByText(InterfacesI18nKey.TranslatorUnavailable)).toBeInTheDocument();
    expect(onChangeInterfaces).not.toHaveBeenCalled();
  });

  test('blocks a platform interceptor interface with paths inherited from a plugin', () => {
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{ [anthropic]: { overridePaths: { postAnthropicMessages: '/messages' } } }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={INTERCEPTOR_INTERFACE_TYPES}
        view={ApplicationRoute.PlatformInterceptors}
        entityBaseUrl="dial-plugin://guard"
        pluginTarget={PluginTarget.Interceptor}
        isPluginEnabled
        isAsset
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(InterfacesI18nKey.PluginOverridePathsError);
    expect(screen.getByRole('textbox', { name: 'postAnthropicMessages' })).toHaveValue('/messages');
    expect(onChangeInterfaces).not.toHaveBeenCalled();
  });

  test('uses the translator target for an inline interceptor translator', async () => {
    render(
      <InterfacesField
        interfaces={{
          [DeploymentInterfaceType.OpenAIResponses]: {
            mode: InterfaceMode.Translator,
            translator: { baseUrl: '', out: DeploymentInterfaceType.OpenAIChatCompletions },
          },
        }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={INTERCEPTOR_INTERFACE_TYPES}
        view={ApplicationRoute.PlatformInterceptors}
        pluginTarget={PluginTarget.Interceptor}
        plugins={{
          options: ['translator', 'guard'],
          targetsByName: { translator: ['translator'], guard: ['interceptor'] },
        }}
        isPluginEnabled
        isAsset
      />,
    );

    await userEvent.click(screen.getByRole('radio', { name: BasicI18nKey.Plugin }));
    expect(screen.getByRole('option', { name: 'dial-plugin://translator' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'dial-plugin://guard' })).toBeNull();
  });

  test('keeps interceptor routing controls disabled in read-only mode', () => {
    render(
      <InterfacesField
        interfaces={{ [anthropic]: { base_url: 'https://guard.example' } }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={INTERCEPTOR_INTERFACE_TYPES}
        view={ApplicationRoute.PlatformInterceptors}
        isAsset
        disabled
      />,
    );

    expect(screen.getByRole('combobox', { name: `interface-${anthropic}-mode` })).toBeDisabled();
    expect(getBaseUrlInput()).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Buttons.AddInterface' })).toBeNull();
  });
});

const MULTI_TYPES = [
  DeploymentInterfaceType.OpenAIChatCompletions,
  DeploymentInterfaceType.OpenAIResponses,
  DeploymentInterfaceType.AnthropicMessages,
];

const SINGLE_TYPE = [DeploymentInterfaceType.OpenAIChatCompletions];

const getBaseUrlInput = () => screen.getByRole('textbox', { name: new RegExp(`^${InterfacesI18nKey.BaseUrl}`) });
// Label renders the required marker as visually hidden "(required)" text inside the label, so it lands in the input's
// accessible name.
const getBaseUrlInputWithRequiredMarker = () =>
  screen.getByRole('textbox', { name: new RegExp(`^${InterfacesI18nKey.BaseUrl}\\s*\\(required\\)$`) });
const queryBaseUrlInputWithRequiredMarker = () =>
  screen.queryByRole('textbox', { name: new RegExp(`^${InterfacesI18nKey.BaseUrl}\\s*\\(required\\)$`) });

describe('InterfacesField', () => {
  test('single allowed type: clicking Add creates the inputs directly, no dropdown', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(<InterfacesField interfaces={{}} onChangeInterfaces={onChangeInterfaces} allowedTypes={SINGLE_TYPE} />);

    await user.click(screen.getByRole('button', { name: 'Buttons.AddInterface' }));

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(onChangeInterfaces).toHaveBeenCalledWith({
      [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: undefined },
    });
  });

  test('single allowed type: add button hides once the type is configured', () => {
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: '' } }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={SINGLE_TYPE}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Buttons.AddInterface' })).not.toBeInTheDocument();
  });

  test('multiple allowed types: Add opens a dropdown listing only unused types', async () => {
    const user = userEvent.setup();
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: 'https://x' } }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={MULTI_TYPES}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Buttons.AddInterface' }));

    const select = screen.getByRole('combobox');
    const optionValues = Array.from(select.querySelectorAll('option'))
      .map((o) => o.getAttribute('value'))
      .filter(Boolean);

    expect(optionValues).toEqual([DeploymentInterfaceType.OpenAIResponses, DeploymentInterfaceType.AnthropicMessages]);
  });

  test('multiple allowed types: selecting a type from the dropdown reveals its inputs and hides the dropdown', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(<InterfacesField interfaces={{}} onChangeInterfaces={onChangeInterfaces} allowedTypes={MULTI_TYPES} />);

    await user.click(screen.getByRole('button', { name: 'Buttons.AddInterface' }));
    await user.selectOptions(screen.getByRole('combobox'), DeploymentInterfaceType.AnthropicMessages);

    expect(onChangeInterfaces).toHaveBeenCalledWith({
      [DeploymentInterfaceType.AnthropicMessages]: { baseUrl: undefined },
    });
  });

  test('multiple allowed types: add button hides once all types are configured', () => {
    render(
      <InterfacesField
        interfaces={{
          [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: 'a' },
          [DeploymentInterfaceType.OpenAIResponses]: { baseUrl: 'b' },
          [DeploymentInterfaceType.AnthropicMessages]: { baseUrl: 'c' },
        }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={MULTI_TYPES}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Buttons.AddInterface' })).not.toBeInTheDocument();
  });

  test('deleting a row removes it and restores add availability', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: 'https://x' } }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Buttons.Delete' }));

    expect(onChangeInterfaces).toHaveBeenCalledWith({});
  });

  test('editing the base URL input calls onChangeInterfaces with the entity-backed camelCase baseUrl field', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: '' } }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
      />,
    );

    await user.type(getBaseUrlInput(), 'x');

    expect(onChangeInterfaces).toHaveBeenCalledWith({
      [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: 'x' },
    });
  });

  test('editing an input value calls onChangeInterfaces with the core-backed snake_case base_url field when isAsset', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: '' } }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        isAsset
      />,
    );

    await user.type(getBaseUrlInput(), 'x');

    expect(onChangeInterfaces).toHaveBeenCalledWith({
      [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: 'x' },
    });
  });

  test('shows a URL validation error for an invalid non-empty value and clears it once valid', async () => {
    const user = userEvent.setup();
    render(
      <ControlledInterfacesField
        initialInterfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: '' } }}
      />,
    );

    const input = getBaseUrlInput();
    await user.type(input, 'not-a-url');

    expect(screen.getByText(ErrorI18nKey.UrlField)).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, 'https://example.com');

    expect(screen.queryByText(ErrorI18nKey.UrlField)).not.toBeInTheDocument();
  });

  test('show a validation error for a blank required base URL', () => {
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: '' } }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={SINGLE_TYPE}
      />,
    );

    expect(screen.queryByText(ErrorI18nKey.UrlField)).not.toBeInTheDocument();
    expect(screen.queryByText(ErrorI18nKey.RequiredField)).toBeInTheDocument();
  });

  test('add button is wrapped in its own container so it does not stretch full width', () => {
    render(<InterfacesField interfaces={{}} onChangeInterfaces={vi.fn()} allowedTypes={SINGLE_TYPE} />);

    const addButton = screen.getByRole('button', { name: 'Buttons.AddInterface' });
    expect(addButton.parentElement?.tagName).toBe('DIV');
    expect(addButton.parentElement?.children).toHaveLength(1);
  });

  test('disabled: hides add/delete controls and disables inputs', () => {
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: 'https://x' } }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={SINGLE_TYPE}
        disabled
      />,
    );

    expect(screen.queryByRole('button', { name: 'Buttons.AddInterface' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Buttons.Delete' })).not.toBeInTheDocument();
    expect(getBaseUrlInput()).toBeDisabled();
  });

  test('renders the interface type as a row title', () => {
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: '' } }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={SINGLE_TYPE}
      />,
    );

    expect(screen.getByText(InterfacesI18nKey.OpenAIChatCompletions)).toBeInTheDocument();
  });

  test('does not render a mode selector when isAsset is not set', () => {
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: '' } }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={SINGLE_TYPE}
      />,
    );

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });
});

describe('InterfacesField — translators disabled', () => {
  const renderRow = (isTranslatorDisabled?: boolean) =>
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: 'http://a' } }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={SINGLE_TYPE}
        translators={[{ name: 'my-translator' }] as any}
        isTranslatorDisabled={isTranslatorDisabled}
        isAsset
      />,
    );
  const modeOptions = () =>
    Array.from(
      screen
        .getByRole('combobox', { name: `interface-${DeploymentInterfaceType.OpenAIChatCompletions}-mode` })
        .querySelectorAll('option'),
    )
      .map((option) => option.getAttribute('value'))
      .filter(Boolean);

  test('offers only Passthrough when translators are disabled', () => {
    renderRow(true);

    expect(modeOptions()).toEqual([InterfaceMode.Passthrough]);
  });

  test('offers Passthrough and Translator otherwise', () => {
    renderRow();

    expect(modeOptions()).toEqual([InterfaceMode.Passthrough, InterfaceMode.Translator]);
  });
});

describe('InterfacesField — asset surfaces: mode & translator', () => {
  const modeSelect = () =>
    screen.getByRole('combobox', { name: `interface-${DeploymentInterfaceType.OpenAIChatCompletions}-mode` });
  const translatorSelect = () => screen.getByRole('combobox', { name: InterfacesI18nKey.SelectTranslator });
  const outSelect = () =>
    screen.getByRole('combobox', {
      name: `interface-${DeploymentInterfaceType.OpenAIChatCompletions}-translator-out`,
    });

  test('defaults to passthrough and shows the base_url input', () => {
    render(
      <ControlledAssetInterfacesField
        initialInterfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: '' } }}
      />,
    );

    expect(getBaseUrlInput()).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: InterfacesI18nKey.SelectTranslator })).not.toBeInTheDocument();
  });

  test('an existing interface with a saved mode of translator still renders identically to passthrough when mode is absent', () => {
    render(
      <ControlledAssetInterfacesField
        initialInterfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: 'https://x' } }}
      />,
    );

    expect(getBaseUrlInput()).toHaveValue('https://x');
  });

  test('shows the override paths of the row type on asset surfaces only', () => {
    const interfaces = { [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: 'https://x' } };
    const { unmount } = render(<ControlledAssetInterfacesField initialInterfaces={interfaces} />);

    expect(screen.getByText(InterfacesI18nKey.OverridePaths)).toBeInTheDocument();
    unmount();

    render(<ControlledInterfacesField initialInterfaces={interfaces} />);

    expect(screen.queryByText(InterfacesI18nKey.OverridePaths)).not.toBeInTheDocument();
  });

  test('switching to translator mode drops overridePaths and hides the editor', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{
          [DeploymentInterfaceType.OpenAIChatCompletions]: {
            base_url: 'https://x',
            overridePaths: { postAzureOpenaiChatCompletions: '/v1/chat/completions' },
          },
        }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        translators={[{ name: 'my-translator' }] as any}
        isAsset
      />,
    );

    await user.selectOptions(modeSelect(), InterfaceMode.Translator);

    expect(onChangeInterfaces).toHaveBeenCalledWith({
      [DeploymentInterfaceType.OpenAIChatCompletions]: {
        base_url: undefined,
        mode: InterfaceMode.Translator,
        overridePaths: undefined,
      },
    });
  });

  test('adding and editing an override path keeps the rest of the interface entry', async () => {
    const user = userEvent.setup();
    render(
      <ControlledAssetInterfacesField
        initialInterfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: 'https://x' } }}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Buttons.AddOverridePath' }));
    await user.type(
      document.getElementById('interface-openaiChatCompletions-override-postAzureOpenaiChatCompletions')!,
      '/p',
    );

    expect(getBaseUrlInput()).toHaveValue('https://x');
    expect(
      document.getElementById('interface-openaiChatCompletions-override-postAzureOpenaiChatCompletions'),
    ).toHaveValue('/p');
  });

  test('switching modes validates only the active source until a translator is selected', async () => {
    const user = userEvent.setup();
    render(
      <ControlledAssetInterfacesField
        initialInterfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: '' } }}
        translators={[{ name: 'my-translator' }]}
      />,
    );
    saveValidationDispatch.mockClear();

    await user.selectOptions(modeSelect(), InterfaceMode.Translator);

    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: `interface-${DeploymentInterfaceType.OpenAIChatCompletions}-base-url`,
      isValid: true,
    });
    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: `interface-${DeploymentInterfaceType.OpenAIChatCompletions}-translator`,
      isValid: false,
    });

    await user.selectOptions(translatorSelect(), 'my-translator');

    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: `interface-${DeploymentInterfaceType.OpenAIChatCompletions}-translator`,
      isValid: true,
    });

    saveValidationDispatch.mockClear();
    await user.selectOptions(modeSelect(), InterfaceMode.Passthrough);

    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: `interface-${DeploymentInterfaceType.OpenAIChatCompletions}-base-url`,
      isValid: false,
    });
    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: `interface-${DeploymentInterfaceType.OpenAIChatCompletions}-translator`,
      isValid: true,
    });
  });

  test('switching mode to translator hides base_url and shows the translator picker', async () => {
    const user = userEvent.setup();
    render(
      <ControlledAssetInterfacesField
        initialInterfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: '' } }}
        translators={[{ name: 'my-translator' }]}
      />,
    );

    await user.selectOptions(modeSelect(), InterfaceMode.Translator);

    expect(
      screen.queryByRole('textbox', { name: new RegExp(`^${InterfacesI18nKey.BaseUrl}`) }),
    ).not.toBeInTheDocument();
    expect(translatorSelect()).toBeInTheDocument();
  });

  test('switching mode to translator clears the previously saved base_url — the two are mutually exclusive', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: 'https://old-value' } }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        isAsset
      />,
    );

    await user.selectOptions(modeSelect(), InterfaceMode.Translator);

    expect(onChangeInterfaces).toHaveBeenCalledWith({
      [DeploymentInterfaceType.OpenAIChatCompletions]: {
        base_url: undefined,
        mode: InterfaceMode.Translator,
      },
    });
  });

  test('switching mode back to passthrough clears the previously saved translator', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{
          [DeploymentInterfaceType.OpenAIChatCompletions]: {
            mode: InterfaceMode.Translator,
            translator: 'my-translator',
          },
        }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        isAsset
      />,
    );

    await user.selectOptions(modeSelect(), InterfaceMode.Passthrough);

    expect(onChangeInterfaces).toHaveBeenCalledWith({
      [DeploymentInterfaceType.OpenAIChatCompletions]: {
        mode: InterfaceMode.Passthrough,
        translator: undefined,
      },
    });
  });

  test('re-entering a base_url after switching back to passthrough starts blank, not with the pre-translator value', async () => {
    const user = userEvent.setup();
    render(
      <ControlledAssetInterfacesField
        initialInterfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: 'https://old-value' } }}
        translators={[{ name: 'my-translator' }]}
      />,
    );

    await user.selectOptions(modeSelect(), InterfaceMode.Translator);
    await user.selectOptions(modeSelect(), InterfaceMode.Passthrough);

    expect(getBaseUrlInput()).toHaveValue('');
  });

  test('selecting a named translator stores it as a plain name reference', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{
          [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: '', mode: InterfaceMode.Translator },
        }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        translators={[{ name: 'my-translator' } as any]}
        isAsset
      />,
    );

    await user.selectOptions(translatorSelect(), 'my-translator');

    expect(onChangeInterfaces).toHaveBeenCalledWith({
      [DeploymentInterfaceType.OpenAIChatCompletions]: {
        base_url: '',
        mode: InterfaceMode.Translator,
        translator: 'my-translator',
      },
    });
  });

  test('selecting Custom reveals an inline base_url input and an out selector, with no in control', async () => {
    const user = userEvent.setup();
    render(
      <ControlledAssetInterfacesField
        initialInterfaces={{
          [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: '', mode: InterfaceMode.Translator },
        }}
      />,
    );

    await user.selectOptions(translatorSelect(), InterfacesI18nKey.Custom);

    expect(screen.getByRole('textbox', { name: new RegExp(`^${EntityFieldsI18nKey.baseUrl}`) })).toBeInTheDocument();
    expect(outSelect()).toBeInTheDocument();
    expect(screen.queryByText(EntityFieldsI18nKey.translatorIn)).not.toBeInTheDocument();
  });

  test('the out selector excludes the interface type this row is configured for', async () => {
    const user = userEvent.setup();
    render(
      <ControlledAssetInterfacesField
        initialInterfaces={{
          [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: '', mode: InterfaceMode.Translator },
        }}
      />,
    );

    await user.selectOptions(translatorSelect(), InterfacesI18nKey.Custom);

    const outOptionValues = Array.from(outSelect().querySelectorAll('option'))
      .map((o) => o.getAttribute('value'))
      .filter(Boolean);

    expect(outOptionValues).not.toContain(DeploymentInterfaceType.OpenAIChatCompletions);
  });

  test('defaults the Custom out value to a type other than the row it is attached to', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{
          [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: '', mode: InterfaceMode.Translator },
        }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        isAsset
      />,
    );

    await user.selectOptions(translatorSelect(), InterfacesI18nKey.Custom);

    const [[updatedInterfaces]] = onChangeInterfaces.mock.calls.slice(-1);
    expect(
      (updatedInterfaces[DeploymentInterfaceType.OpenAIChatCompletions] as { out: DeploymentInterfaceType }).out,
    ).not.toBe(DeploymentInterfaceType.OpenAIChatCompletions);
  });

  test('filling in the Custom translator stores an inline base_url/out object, not a name', async () => {
    const user = userEvent.setup();
    render(
      <ControlledAssetInterfacesField
        initialInterfaces={{
          [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: '', mode: InterfaceMode.Translator },
        }}
      />,
    );

    await user.selectOptions(translatorSelect(), InterfacesI18nKey.Custom);
    await user.type(screen.getByRole('textbox', { name: new RegExp(`^${EntityFieldsI18nKey.baseUrl}`) }), 'x');

    expect(screen.getByRole('textbox', { name: new RegExp(`^${EntityFieldsI18nKey.baseUrl}`) })).toHaveValue('x');
  });

  test('selects a plugin for a custom translator when plugins are enabled', async () => {
    const user = userEvent.setup();
    const type = DeploymentInterfaceType.OpenAIChatCompletions;
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{
          [type]: {
            mode: InterfaceMode.Translator,
            translator: { baseUrl: '', out: DeploymentInterfaceType.OpenAIResponses },
          },
        }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        plugins={{ options: ['example', 'other-plugin'] }}
        isAsset
        isPluginEnabled
      />,
    );

    await user.click(screen.getByRole('radio', { name: BasicI18nKey.Plugin }));
    expect(onChangeInterfaces).toHaveBeenCalledWith({
      [type]: {
        mode: InterfaceMode.Translator,
        translator: { baseUrl: '', out: DeploymentInterfaceType.OpenAIResponses },
      },
    });
    expect(screen.getByRole('option', { name: 'dial-plugin://example' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'dial-plugin://other-plugin' })).toBeInTheDocument();
    await user.selectOptions(
      screen.getByRole('combobox', { name: BasicI18nKey.SelectPlugin }),
      'dial-plugin://example',
    );
    expect(onChangeInterfaces).toHaveBeenLastCalledWith({
      [type]: {
        mode: InterfaceMode.Translator,
        translator: { baseUrl: 'dial-plugin://example', out: DeploymentInterfaceType.OpenAIResponses },
      },
    });
  });

  test('keeps the URL-only translator control when plugins are disabled even if options are supplied', () => {
    const type = DeploymentInterfaceType.OpenAIChatCompletions;
    render(
      <InterfacesField
        interfaces={{
          [type]: {
            mode: InterfaceMode.Translator,
            translator: { baseUrl: '', out: DeploymentInterfaceType.OpenAIResponses },
          },
        }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={SINGLE_TYPE}
        plugins={{ options: ['example'] }}
        isAsset
      />,
    );

    expect(screen.getByRole('textbox', { name: new RegExp(`^${EntityFieldsI18nKey.baseUrl}`) })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: BasicI18nKey.Plugin })).not.toBeInTheDocument();
  });

  test('renders a default headers editor and Defaults/Features buttons for an asset interface', () => {
    render(
      <ControlledAssetInterfacesField
        initialInterfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { base_url: '' } }}
      />,
    );

    expect(screen.getByText(EntityFieldsI18nKey.defaultHeaders)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buttons.Defaults' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buttons.Features' })).toBeInTheDocument();
  });
});

describe('InterfacesField — entity base URL fallback', () => {
  const toggleEntityBaseUrlButton = () => screen.getByRole('button', { name: 'toggle-entity-base-url' });

  // Holds both the interfaces and the entity-level base URL so a test can flip the fallback the way
  // the Properties views do (clearing/refilling the entity base_url re-renders InterfacesField).
  const ControlledFallbackField = ({
    initialEntityBaseUrl,
    isAsset,
  }: {
    initialEntityBaseUrl?: string;
    isAsset?: boolean;
  }) => {
    const [interfaces, setInterfaces] = useState<Record<string, InterfaceValue>>({
      [DeploymentInterfaceType.OpenAIChatCompletions]: isAsset ? { base_url: undefined } : { baseUrl: undefined },
    });
    const [entityBaseUrl, setEntityBaseUrl] = useState(initialEntityBaseUrl);
    return (
      <div>
        <button onClick={() => setEntityBaseUrl((prev) => (prev ? undefined : 'https://entity'))}>
          toggle-entity-base-url
        </button>
        <InterfacesField
          interfaces={interfaces}
          onChangeInterfaces={setInterfaces}
          allowedTypes={SINGLE_TYPE}
          isAsset={isAsset}
          entityBaseUrl={entityBaseUrl}
        />
      </div>
    );
  };

  test('an empty base URL carries no required marker while the entity-level base URL is set', () => {
    render(<ControlledFallbackField initialEntityBaseUrl="https://entity" />);

    expect(getBaseUrlInput()).toBeInTheDocument();
    expect(queryBaseUrlInputWithRequiredMarker()).toBeNull();
  });

  test('an empty base URL carries the required marker while the entity-level base URL is empty', () => {
    render(<ControlledFallbackField />);

    expect(getBaseUrlInputWithRequiredMarker()).toBeInTheDocument();
  });

  test('clearing a filled base URL stores undefined, not an empty string', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: 'https://x' } }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
      />,
    );

    await user.clear(getBaseUrlInput());

    expect(onChangeInterfaces).toHaveBeenCalledWith({
      [DeploymentInterfaceType.OpenAIChatCompletions]: { baseUrl: undefined },
    });
  });

  test('clearing a filled base URL shows no required error while the entity-level base URL is set', async () => {
    const user = userEvent.setup();
    render(<ControlledFallbackField initialEntityBaseUrl="https://entity" />);

    await user.type(getBaseUrlInput(), 'https://x');
    await user.clear(getBaseUrlInput());

    expect(screen.queryByText(ErrorI18nKey.RequiredField)).not.toBeInTheDocument();
    expect(screen.queryByText(ErrorI18nKey.UrlField)).not.toBeInTheDocument();
  });

  test('clearing a filled base URL shows the required error with no entity-level base URL', async () => {
    const user = userEvent.setup();
    render(<ControlledFallbackField />);

    await user.type(getBaseUrlInput(), 'https://x');
    await user.clear(getBaseUrlInput());

    expect(screen.getByText(ErrorI18nKey.RequiredField)).toBeInTheDocument();
  });

  test('clearing the entity-level base URL re-flags an empty row as required', async () => {
    const user = userEvent.setup();
    render(<ControlledFallbackField initialEntityBaseUrl="https://entity" />);

    await user.click(toggleEntityBaseUrlButton());

    expect(screen.getByText(ErrorI18nKey.RequiredField)).toBeInTheDocument();
    expect(getBaseUrlInputWithRequiredMarker()).toBeInTheDocument();
  });

  test('refilling the entity-level base URL clears an existing required error', async () => {
    const user = userEvent.setup();
    render(<ControlledFallbackField />);

    await user.type(getBaseUrlInput(), 'https://x');
    await user.clear(getBaseUrlInput());
    expect(screen.getByText(ErrorI18nKey.RequiredField)).toBeInTheDocument();

    await user.click(toggleEntityBaseUrlButton());

    expect(screen.queryByText(ErrorI18nKey.RequiredField)).not.toBeInTheDocument();
    expect(queryBaseUrlInputWithRequiredMarker()).toBeNull();
  });

  test('asset surface: an empty snake_case base_url is optional while the entity-level base URL is set', () => {
    render(<ControlledFallbackField initialEntityBaseUrl="https://entity" isAsset />);

    expect(getBaseUrlInput()).toBeInTheDocument();
    expect(queryBaseUrlInputWithRequiredMarker()).toBeNull();
  });
});

describe('InterfacesField — plugin base URLs', () => {
  const type = DeploymentInterfaceType.OpenAIChatCompletions;
  const overridePaths = { postAzureOpenaiChatCompletions: '/v1/chat/completions' };
  const conflictField = `interface-${type}-plugin-override-paths`;

  beforeEach(() => {
    saveValidationDispatch.mockClear();
  });

  test('filters passthrough by the parent target and inline translators by the translator target', async () => {
    const user = userEvent.setup();
    const plugins = {
      options: ['model-plugin', 'translator-plugin'],
      targetsByName: { 'model-plugin': ['model'], 'translator-plugin': ['translator'] },
    };
    const { rerender } = render(
      <InterfacesField
        interfaces={{ [type]: { mode: InterfaceMode.Passthrough } }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={SINGLE_TYPE}
        isAsset
        isPluginEnabled
        pluginTarget={PluginTarget.Model}
        plugins={plugins}
      />,
    );
    await user.click(screen.getByRole('radio', { name: BasicI18nKey.Plugin }));
    expect(screen.getByRole('option', { name: 'dial-plugin://model-plugin' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'dial-plugin://translator-plugin' })).toBeNull();

    rerender(
      <InterfacesField
        interfaces={{
          [type]: {
            mode: InterfaceMode.Translator,
            translator: { baseUrl: '', out: DeploymentInterfaceType.OpenAIResponses },
          },
        }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={SINGLE_TYPE}
        isAsset
        isPluginEnabled
        pluginTarget={PluginTarget.Model}
        plugins={plugins}
      />,
    );
    await user.click(screen.getByRole('radio', { name: BasicI18nKey.Plugin }));
    expect(screen.getByRole('option', { name: 'dial-plugin://translator-plugin' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'dial-plugin://model-plugin' })).toBeNull();
  });

  test('selects a plugin into the interface base_url without changing passthrough mode', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{ [type]: { mode: InterfaceMode.Passthrough } }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        isAsset
        isPluginEnabled
        plugins={{ options: ['example', 'other-plugin'] }}
      />,
    );

    await user.click(screen.getByRole('radio', { name: BasicI18nKey.Plugin }));
    expect(screen.getByRole('option', { name: 'dial-plugin://other-plugin' })).toBeInTheDocument();
    await user.selectOptions(
      screen.getByRole('combobox', { name: BasicI18nKey.SelectPlugin }),
      'dial-plugin://example',
    );

    expect(onChangeInterfaces).toHaveBeenLastCalledWith({
      [type]: { mode: InterfaceMode.Passthrough, base_url: 'dial-plugin://example' },
    });
  });

  test('keeps an empty interface valid when it inherits the model plugin', () => {
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{ [type]: {} }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        isAsset
        isPluginEnabled
        entityBaseUrl="dial-plugin://example"
      />,
    );

    expect(screen.getByRole('textbox', { name: BasicI18nKey.URL })).toHaveValue('');
    expect(screen.queryByText(ErrorI18nKey.RequiredField)).not.toBeInTheDocument();
    expect(onChangeInterfaces).not.toHaveBeenCalled();
    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: `interface-${type}`,
      isValid: true,
    });
  });

  test('blocks an inherited plugin conflict without removing paths and clears it when the model URL becomes HTTP', () => {
    const onChangeInterfaces = vi.fn();
    const interfaces = { [type]: { overridePaths } };
    const { rerender } = render(
      <InterfacesField
        interfaces={interfaces}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        isAsset
        isPluginEnabled
        entityBaseUrl="dial-plugin://example"
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(InterfacesI18nKey.PluginOverridePathsError);
    expect(screen.getByRole('textbox', { name: 'postAzureOpenaiChatCompletions' })).toHaveValue(
      overridePaths.postAzureOpenaiChatCompletions,
    );
    expect(onChangeInterfaces).not.toHaveBeenCalled();
    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: conflictField,
      isValid: false,
    });

    saveValidationDispatch.mockClear();
    rerender(
      <InterfacesField
        interfaces={interfaces}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        isAsset
        isPluginEnabled
        entityBaseUrl="https://example.com"
      />,
    );
    expect(screen.queryByText(InterfacesI18nKey.PluginOverridePathsError)).not.toBeInTheDocument();
    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: conflictField,
      isValid: true,
    });
  });

  test('prefers an explicit HTTP interface URL over an inherited plugin for conflict validation', () => {
    render(
      <InterfacesField
        interfaces={{ [type]: { base_url: 'https://example.com', overridePaths } }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={SINGLE_TYPE}
        isAsset
        isPluginEnabled
        entityBaseUrl="dial-plugin://example"
      />,
    );

    expect(screen.queryByText(InterfacesI18nKey.PluginOverridePathsError)).not.toBeInTheDocument();
    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: conflictField,
      isValid: true,
    });
  });

  test('clears an explicit plugin conflict when the override path is removed', async () => {
    const user = userEvent.setup();
    const Controlled = () => {
      const [interfaces, setInterfaces] = useState<Record<string, BaseUrlInterfaceValue>>({
        [type]: { base_url: 'dial-plugin://example', overridePaths },
      });
      return (
        <InterfacesField
          interfaces={interfaces}
          onChangeInterfaces={setInterfaces}
          allowedTypes={SINGLE_TYPE}
          isAsset
          isPluginEnabled
          entityBaseUrl="https://example.com"
        />
      );
    };
    render(<Controlled />);

    expect(screen.getByRole('alert')).toHaveTextContent(InterfacesI18nKey.PluginOverridePathsError);
    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: conflictField,
      isValid: false,
    });
    saveValidationDispatch.mockClear();
    await user.click(screen.getByRole('button', { name: 'Buttons.Delete postAzureOpenaiChatCompletions' }));

    expect(screen.queryByText(InterfacesI18nKey.PluginOverridePathsError)).not.toBeInTheDocument();
    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: conflictField,
      isValid: true,
    });
  });

  test('retains a missing interface plugin reference without emitting a change', () => {
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{ [type]: { base_url: 'dial-plugin://missing/v2' } }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        isAsset
        isPluginEnabled
        plugins={{ options: ['example'] }}
      />,
    );

    expect(screen.getByRole('radio', { name: BasicI18nKey.Plugin })).toBeChecked();
    expect(screen.getByRole('option', { name: 'dial-plugin://missing' })).toBeInTheDocument();
    expect(onChangeInterfaces).not.toHaveBeenCalled();
    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: `interface-${type}`,
      isValid: true,
    });
  });

  test('does not offer plugin selection or plugin conflict validation without opt-in', () => {
    render(
      <InterfacesField
        interfaces={{ [type]: { overridePaths } }}
        onChangeInterfaces={vi.fn()}
        allowedTypes={SINGLE_TYPE}
        isAsset
        entityBaseUrl="dial-plugin://example"
      />,
    );

    expect(getBaseUrlInput()).toHaveValue('');
    expect(screen.queryByRole('radio', { name: BasicI18nKey.Plugin })).not.toBeInTheDocument();
    expect(screen.queryByText(InterfacesI18nKey.PluginOverridePathsError)).not.toBeInTheDocument();
  });
});

describe('InterfacesField — upstream endpoint fallback', () => {
  const getEndpointInputWithRequiredMarker = () =>
    screen.getByRole('textbox', { name: new RegExp(`^${EntityFieldsI18nKey.endpoint}\\s*\\(required\\)$`) });
  const queryEndpointInputWithRequiredMarker = () =>
    screen.queryByRole('textbox', { name: new RegExp(`^${EntityFieldsI18nKey.endpoint}\\s*\\(required\\)$`) });

  const ControlledUpstreamFallbackField = ({ initialUpstreamBaseUrl }: { initialUpstreamBaseUrl?: string }) => {
    const [upstreamBaseUrl, setUpstreamBaseUrl] = useState(initialUpstreamBaseUrl);
    return (
      <div>
        <button onClick={() => setUpstreamBaseUrl((prev) => (prev ? undefined : 'https://upstream'))}>
          toggle-upstream-base-url
        </button>
        <InterfacesField
          interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { endpoint: undefined } }}
          onChangeInterfaces={vi.fn()}
          allowedTypes={SINGLE_TYPE}
          variant={InterfaceFieldVariant.Endpoint}
          upstreamBaseUrl={upstreamBaseUrl}
        />
      </div>
    );
  };

  test('requires an empty endpoint when the upstream Base URL is absent', () => {
    render(<ControlledUpstreamFallbackField />);

    expect(getEndpointInputWithRequiredMarker()).toBeInTheDocument();
    expect(screen.getByText(ErrorI18nKey.RequiredField)).toBeInTheDocument();
    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: `interface-${DeploymentInterfaceType.OpenAIChatCompletions}`,
      isValid: false,
    });
  });

  test('updates an empty endpoint validation when the upstream Base URL changes', async () => {
    const user = userEvent.setup();
    render(<ControlledUpstreamFallbackField />);
    saveValidationDispatch.mockClear();

    await user.click(screen.getByRole('button', { name: 'toggle-upstream-base-url' }));

    expect(queryEndpointInputWithRequiredMarker()).toBeNull();
    expect(screen.queryByText(ErrorI18nKey.RequiredField)).toBeNull();
    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: `interface-${DeploymentInterfaceType.OpenAIChatCompletions}`,
      isValid: true,
    });

    saveValidationDispatch.mockClear();
    await user.click(screen.getByRole('button', { name: 'toggle-upstream-base-url' }));

    expect(getEndpointInputWithRequiredMarker()).toBeInTheDocument();
    expect(screen.getByText(ErrorI18nKey.RequiredField)).toBeInTheDocument();
    expect(saveValidationDispatch).toHaveBeenCalledWith({
      type: 'SET_FIELD_VALIDATION',
      field: `interface-${DeploymentInterfaceType.OpenAIChatCompletions}`,
      isValid: false,
    });
  });
});

describe('InterfacesField — upstream endpoint variant', () => {
  const getEndpointInput = () =>
    screen.getByRole('textbox', { name: new RegExp(`^${EntityFieldsI18nKey.endpoint}(\\s*\\(required\\))?$`) });

  test('adding an interface stores an absent endpoint, not an empty string', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{}}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        variant={InterfaceFieldVariant.Endpoint}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Buttons.AddInterface' }));

    expect(onChangeInterfaces).toHaveBeenCalledWith({
      [DeploymentInterfaceType.OpenAIChatCompletions]: { endpoint: undefined },
    });
  });

  test('clearing a filled endpoint stores undefined, not an empty string', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { endpoint: 'https://x' } }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        variant={InterfaceFieldVariant.Endpoint}
      />,
    );

    await user.clear(getEndpointInput());

    expect(onChangeInterfaces).toHaveBeenCalledWith({
      [DeploymentInterfaceType.OpenAIChatCompletions]: { endpoint: undefined },
    });
  });

  test('editing the endpoint passes the typed value through', async () => {
    const user = userEvent.setup();
    const onChangeInterfaces = vi.fn();
    render(
      <InterfacesField
        interfaces={{ [DeploymentInterfaceType.OpenAIChatCompletions]: { endpoint: 'https://x' } }}
        onChangeInterfaces={onChangeInterfaces}
        allowedTypes={SINGLE_TYPE}
        variant={InterfaceFieldVariant.Endpoint}
      />,
    );

    await user.type(getEndpointInput(), 'y');

    expect(onChangeInterfaces).toHaveBeenCalledWith({
      [DeploymentInterfaceType.OpenAIChatCompletions]: { endpoint: 'https://xy' },
    });
  });
});
