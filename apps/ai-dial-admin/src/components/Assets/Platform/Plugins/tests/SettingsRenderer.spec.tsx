import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import SchemaUiRenderer from '@/src/components/Common/SchemaUIRenderer/SchemaUIRenderer';

describe('Settings schema renderer', () => {
  test.each(['number', 'integer'])('edits a %s without changing unknown values', async (type) => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SchemaUiRenderer
        schema={{ isRoot: true, properties: { count: { type } } }}
        data={{ count: 5, unknown: { nested: true } }}
        onChangeConfiguration={onChange}
      />,
    );
    const input = screen.getByRole('spinbutton', { name: /count/i });
    await user.clear(input);
    await user.type(input, '12');
    expect(onChange).toHaveBeenLastCalledWith({ count: 12, unknown: { nested: true } });
  });

  test('cannot represent an incomplete negative numeric edit as an object value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SchemaUiRenderer
        schema={{ isRoot: true, properties: { count: { type: 'number' } } }}
        data={{ count: 5 }}
        onChangeConfiguration={onChange}
      />,
    );
    const input = screen.getByRole('spinbutton', { name: /count/i });
    await user.clear(input);
    await user.type(input, '-');
    expect(input).toHaveValue(null);
    expect(onChange).toHaveBeenLastCalledWith({ count: undefined });
  });

  test('emits undefined when a numeric input is cleared', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SchemaUiRenderer
        schema={{ isRoot: true, properties: { count: { type: 'number' } } }}
        data={{ count: 5 }}
        onChangeConfiguration={onChange}
      />,
    );
    const input = screen.getByRole('spinbutton', { name: /count/i });
    await user.clear(input);
    expect(onChange).toHaveBeenLastCalledWith({ count: undefined });
  });

  test('does not inject an absent boolean while editing a sibling', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SchemaUiRenderer
        schema={{ isRoot: true, properties: { name: { type: 'string' }, enabled: { type: 'boolean' } } }}
        data={{ name: 'a' }}
        onChangeConfiguration={onChange}
      />,
    );
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'b');
    expect(onChange).toHaveBeenLastCalledWith({ name: 'ab' });
  });

  test('displays an absent boolean as unchecked', () => {
    render(
      <SchemaUiRenderer
        schema={{ isRoot: true, properties: { enabled: { type: 'boolean' } } }}
        data={{}}
        onChangeConfiguration={vi.fn()}
      />,
    );
    expect(screen.getByRole('switch', { name: /enabled/i })).not.toBeChecked();
  });

  test('edits a boolean without changing unknown values', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SchemaUiRenderer
        schema={{ isRoot: true, properties: { enabled: { type: 'boolean' } } }}
        data={{ enabled: false, unknown: 'keep' }}
        onChangeConfiguration={onChange}
      />,
    );
    await user.click(screen.getByRole('switch', { name: /enabled/i }));
    expect(onChange).toHaveBeenLastCalledWith({ enabled: true, unknown: 'keep' });
  });

  test('edits a string enum without changing unknown values', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SchemaUiRenderer
        schema={{ isRoot: true, properties: { kind: { type: 'string', enum: ['one', 'two'] } } }}
        data={{ kind: 'one', unknown: 'keep' }}
        onChangeConfiguration={onChange}
      />,
    );
    await user.click(screen.getByRole('combobox', { name: /kind/i }));
    await user.click(screen.getByText('two'));
    expect(onChange).toHaveBeenLastCalledWith({ kind: 'two', unknown: 'keep' });
  });

  test('edits a nested string without changing nested unknown values', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SchemaUiRenderer
        schema={{ isRoot: true, properties: { nested: { type: 'object', properties: { name: { type: 'string' } } } } }}
        data={{ nested: { name: 'a', unknown: 'keep' }, extra: true }}
        onChangeConfiguration={onChange}
      />,
    );
    await user.type(screen.getByRole('textbox', { name: /name/i }), 'b');
    expect(onChange).toHaveBeenLastCalledWith({ nested: { name: 'ab', unknown: 'keep' }, extra: true });
  });

  test('does not inject an absent object or array while editing a sibling', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SchemaUiRenderer
        schema={{
          isRoot: true,
          properties: {
            name: { type: 'string' },
            nested: { type: 'object', properties: { child: { type: 'string' } } },
            tags: { type: 'array', items: { type: 'string' } },
          },
        }}
        data={{ name: 'a' }}
        onChangeConfiguration={onChange}
      />,
    );
    await user.type(screen.getByRole('textbox', { name: /^name$/i }), 'b');
    expect(onChange).toHaveBeenLastCalledWith({ name: 'ab' });
  });

  test('edits a string array without changing unknown values', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SchemaUiRenderer
        schema={{ isRoot: true, properties: { tags: { type: 'array', items: { type: 'string' } } } }}
        data={{ tags: ['one'], unknown: 'keep' }}
        onChangeConfiguration={onChange}
      />,
    );
    await user.type(screen.getByRole('textbox', { name: /item 1/i }), 'x');
    expect(onChange).toHaveBeenLastCalledWith({ tags: ['onex'], unknown: 'keep' });
  });

  test('emits the cleared value of a string array item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SchemaUiRenderer
        schema={{ isRoot: true, properties: { tags: { type: 'array', items: { type: 'string' } } } }}
        data={{ tags: ['one'], unknown: 'keep' }}
        onChangeConfiguration={onChange}
      />,
    );
    await user.clear(screen.getByRole('textbox', { name: /item 1/i }));
    expect(onChange).toHaveBeenLastCalledWith({ tags: [undefined], unknown: 'keep' });
  });

  test('removes an array item without dropping other fields', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SchemaUiRenderer
        schema={{ isRoot: true, properties: { tags: { type: 'array', items: { type: 'string' } } } }}
        data={{ tags: ['one'], unknown: 'keep' }}
        onChangeConfiguration={onChange}
      />,
    );
    await user.click(screen.getByRole('button', { name: /remove item: item 1/i }));
    expect(onChange).toHaveBeenLastCalledWith({ tags: [], unknown: 'keep' });
  });

  test('emits undefined when an optional string property is cleared', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SchemaUiRenderer
        schema={{ isRoot: true, properties: { name: { type: 'string' }, other: { type: 'string' } } }}
        data={{ name: 'a', other: 'b', unknown: 'keep' }}
        onChangeConfiguration={onChange}
      />,
    );
    await user.clear(screen.getByRole('textbox', { name: /^name$/i }));
    expect(onChange).toHaveBeenLastCalledWith({ name: undefined, other: 'b', unknown: 'keep' });
  });

  test('renders and edits a local draft-07 definition reference', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SchemaUiRenderer
        schema={{
          isRoot: true,
          definitions: { Label: { type: 'string' } },
          properties: { label: { $ref: '#/definitions/Label' } },
        }}
        data={{ label: 'a', unknown: 'keep' }}
        onChangeConfiguration={onChange}
      />,
    );
    await user.type(screen.getByRole('textbox', { name: /label/i }), 'b');
    expect(onChange).toHaveBeenLastCalledWith({ label: 'ab', unknown: 'keep' });
  });
});
