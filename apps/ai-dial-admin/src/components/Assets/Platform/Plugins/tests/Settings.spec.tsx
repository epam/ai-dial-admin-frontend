import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ComponentProps, useState } from 'react';
import { describe, expect, test, vi } from 'vitest';

import Settings from '@/src/components/Assets/Platform/Plugins/Settings';
import { ButtonsI18nKey, EntitiesI18nKey, PluginI18nKey } from '@/src/constants/i18n';

const schema = {
  type: 'object',
  properties: { name: { type: 'string' }, other: { type: 'string' } },
};

const Draft = (props: Partial<ComponentProps<typeof Settings>>) => {
  const [value, setValue] = useState<Record<string, unknown>>({ name: 'a', unknown: 'keep' });
  const [text, setText] = useState(JSON.stringify(value));
  const [isValid, setIsValid] = useState(true);
  const onChangeText = (next: string) => {
    setText(next);
    try {
      const parsed: unknown = JSON.parse(next);
      if (parsed == null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setIsValid(false);
        return;
      }
      setValue(parsed as Record<string, unknown>);
      setIsValid(true);
    } catch {
      setIsValid(false);
    }
  };
  const onChangeValue = (next: Record<string, unknown>) => {
    setValue(next);
    setText(JSON.stringify(next));
  };
  return (
    <Settings
      value={value}
      schema={schema}
      jsonText={text}
      isJsonValid={isValid}
      onChangeText={onChangeText}
      onChangeValue={onChangeValue}
      {...props}
    />
  );
};

describe('Settings', () => {
  test('starts with controlled JSON and forwards text edits', async () => {
    const user = userEvent.setup();
    const onChangeText = vi.fn();
    render(<Draft onChangeText={onChangeText} />);

    expect(screen.getByRole('combobox', { name: /^Compare\.View/ })).toHaveAccessibleName(/Plugin\.JSONEditor/);
    expect(screen.getByRole('textbox', { name: 'JSON editor' })).toHaveValue('{"name":"a","unknown":"keep"}');
    await user.type(screen.getByRole('textbox', { name: 'JSON editor' }), 'x');
    expect(onChangeText).toHaveBeenCalled();
  });

  test('round-trips form edits without losing unknown or adding absent values', async () => {
    const user = userEvent.setup();
    render(<Draft />);

    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(EntitiesI18nKey.Form));
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'b');
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(PluginI18nKey.JSONEditor));
    expect(screen.getByRole('textbox', { name: 'JSON editor' })).toHaveValue('{"name":"ab","unknown":"keep"}');
  });

  test('edits a supported boolean without losing unknown values', async () => {
    const user = userEvent.setup();
    const onChangeValue = vi.fn();
    const fieldSchema = {
      type: 'object',
      properties: { enabled: { type: 'boolean' }, kind: { type: 'string', enum: ['one', 'two'] } },
    };
    render(
      <Draft
        schema={fieldSchema}
        value={{ enabled: false, kind: 'one', extra: 'keep' }}
        onChangeValue={onChangeValue}
      />,
    );
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(EntitiesI18nKey.Form));
    await user.click(screen.getByRole('switch', { name: /enabled/i }));
    expect(onChangeValue).toHaveBeenLastCalledWith({ enabled: true, kind: 'one', extra: 'keep' });
  });

  test('edits a supported string enum without losing unknown values', async () => {
    const user = userEvent.setup();
    const onChangeValue = vi.fn();
    const fieldSchema = { type: 'object', properties: { kind: { type: 'string', enum: ['one', 'two'] } } };
    render(<Draft schema={fieldSchema} value={{ kind: 'one', extra: 'keep' }} onChangeValue={onChangeValue} />);
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(EntitiesI18nKey.Form));
    await user.click(screen.getByRole('combobox', { name: /kind/i }));
    await user.click(screen.getByText('two'));
    expect(onChangeValue).toHaveBeenLastCalledWith({ kind: 'two', extra: 'keep' });
  });

  test('preserves an intentionally empty string while retaining unknown keys', async () => {
    const user = userEvent.setup();
    render(<Draft />);
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(EntitiesI18nKey.Form));
    await user.clear(screen.getByRole('textbox', { name: /name/i }));
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(PluginI18nKey.JSONEditor));
    expect(screen.getByRole('textbox', { name: 'JSON editor' })).toHaveValue('{"name":"","unknown":"keep"}');
  });

  test('continues editing after clearing a string', async () => {
    const user = userEvent.setup();
    render(<Draft />);
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(EntitiesI18nKey.Form));
    const input = screen.getByRole('textbox', { name: /name/i });
    await user.clear(input);
    await user.type(input, 'new');
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(PluginI18nKey.JSONEditor));
    expect(screen.getByRole('textbox', { name: 'JSON editor' })).toHaveValue('{"name":"new","unknown":"keep"}');
  });

  test('removes an optional property separately without removing unknown keys', async () => {
    const user = userEvent.setup();
    render(<Draft />);
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(EntitiesI18nKey.Form));
    await user.click(screen.getByRole('button', { name: `${ButtonsI18nKey.Remove} name` }));
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(PluginI18nKey.JSONEditor));
    expect(screen.getByRole('textbox', { name: 'JSON editor' })).toHaveValue('{"unknown":"keep"}');
  });

  test('does not offer removal of a required property', async () => {
    const user = userEvent.setup();
    render(<Draft schema={{ ...schema, required: ['name'] }} />);
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(EntitiesI18nKey.Form));
    expect(screen.queryByRole('button', { name: `${ButtonsI18nKey.Remove} name` })).toBeNull();
  });

  test('does not change the draft merely by opening Form', async () => {
    const user = userEvent.setup();
    const onChangeValue = vi.fn();
    render(<Draft onChangeValue={onChangeValue} />);
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(EntitiesI18nKey.Form));
    expect(screen.getByRole('textbox', { name: /name/i })).toHaveValue('a');
    expect(onChangeValue).not.toHaveBeenCalled();
  });

  test('preserves nested unknown settings during form edits', async () => {
    const user = userEvent.setup();
    const value = { name: 'a', unknown: { nested: ['one'] } };
    const onChangeValue = vi.fn();
    render(<Draft value={value} onChangeValue={onChangeValue} />);
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(EntitiesI18nKey.Form));
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'b');
    expect(onChangeValue).toHaveBeenLastCalledWith({ name: 'ab', unknown: { nested: ['one'] } });
  });

  test('shows JSON edits when switching to Form', async () => {
    const user = userEvent.setup();
    render(<Draft />);
    const editor = screen.getByRole('textbox', { name: 'JSON editor' });
    await user.clear(editor);
    await user.paste('{"name":"new","unknown":123}');
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(EntitiesI18nKey.Form));
    expect(screen.getByRole('textbox', { name: /name/i })).toHaveValue('new');
    await user.type(screen.getByRole('textbox', { name: /name/i }), '!');
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(PluginI18nKey.JSONEditor));
    expect(screen.getByRole('textbox', { name: 'JSON editor' })).toHaveValue('{"name":"new!","unknown":123}');
  });

  test('disables Form without a schema', async () => {
    const user = userEvent.setup();
    render(<Draft schema={undefined} />);
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    expect(screen.getByRole('option', { name: EntitiesI18nKey.Form })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(PluginI18nKey.NoSchema)).toBeInTheDocument();
  });

  test.each([
    { type: 'object', properties: { name: { type: 'string', default: 'injected' } } },
    { type: 'object', properties: { name: { $ref: 'https://example.com/schema' } } },
    { type: 'object', properties: { nested: { type: 'object', properties: {} } } },
  ])('falls back for an unverified schema %#', async (unsupported) => {
    const user = userEvent.setup();
    render(<Draft schema={unsupported} />);
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    expect(screen.getByRole('option', { name: EntitiesI18nKey.Form })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(PluginI18nKey.UnsupportedSchema)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'JSON editor' })).toHaveValue('{"name":"a","unknown":"keep"}');
  });

  test('keeps invalid JSON text and prevents switching to Form', async () => {
    const user = userEvent.setup();
    render(<Draft />);
    const editor = screen.getByRole('textbox', { name: 'JSON editor' });
    await user.clear(editor);
    await user.paste('{');
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    expect(screen.getByRole('option', { name: EntitiesI18nKey.Form })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(PluginI18nKey.InvalidSettings)).toBeInTheDocument();
    expect(editor).toHaveValue('{');
  });

  test('keeps the JSON editor and form read-only', async () => {
    const user = userEvent.setup();
    const onChangeValue = vi.fn();
    render(<Draft readonly onChangeValue={onChangeValue} />);
    expect(screen.queryByRole('textbox', { name: 'JSON editor' })).toBeNull();
    expect(screen.getByText('{"name":"a","unknown":"keep"}')).toBeInTheDocument();
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(EntitiesI18nKey.Form));
    expect(screen.getByRole('textbox', { name: /name/i })).toBeDisabled();
    expect(screen.queryByRole('button', { name: `${ButtonsI18nKey.Remove} name` })).toBeNull();
    expect(onChangeValue).not.toHaveBeenCalled();
  });

  test('refreshes the form when the parent restores the draft', async () => {
    const user = userEvent.setup();
    const props = {
      value: { name: 'draft', unknown: 'keep' },
      schema,
      jsonText: '{"name":"draft","unknown":"keep"}',
      isJsonValid: true,
      onChangeText: vi.fn(),
      onChangeValue: vi.fn(),
    };
    const { rerender } = render(<Settings {...props} />);
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(EntitiesI18nKey.Form));
    expect(screen.getByRole('textbox', { name: /name/i })).toHaveValue('draft');
    rerender(<Settings {...props} value={{ name: 'saved', unknown: 'keep' }} />);
    expect(screen.getByRole('textbox', { name: /name/i })).toHaveValue('saved');
  });

  test('returns to JSON if the schema becomes unsupported while Form is open', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Draft />);
    await user.click(screen.getByRole('combobox', { name: /^Compare\.View/ }));
    await user.click(screen.getByText(EntitiesI18nKey.Form));
    rerender(<Draft schema={{ type: 'object', properties: { name: { type: 'number' } } }} />);
    expect(screen.getByRole('combobox', { name: /^Compare\.View/ })).toHaveAccessibleName(/Plugin\.JSONEditor/);
    expect(screen.getByText(PluginI18nKey.UnsupportedSchema)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'JSON editor' })).toHaveValue('{"name":"a","unknown":"keep"}');
  });
});
