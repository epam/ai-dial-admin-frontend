import { act, renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { usePluginSettings } from '@/src/components/Assets/Platform/Plugins/use-plugin-settings';

describe('usePluginSettings', () => {
  test('retains invalid JSON and does not change the settings object', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => usePluginSettings({ greeting: 'hello' }, onChange));

    act(() => result.current.onChangeText('{'));

    expect(result.current.text).toBe('{');
    expect(result.current.isValid).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  test.each(['null', '[]', '42', '"text"'])('rejects non-object JSON %s', (text) => {
    const onChange = vi.fn();
    const { result } = renderHook(() => usePluginSettings({}, onChange));

    act(() => result.current.onChangeText(text));

    expect(result.current.text).toBe(text);
    expect(result.current.isValid).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('rejects an explicit null supplied through whole-entry JSON', () => {
    const invalidValue: Record<string, unknown> = JSON.parse('null');
    const { result } = renderHook(() => usePluginSettings(invalidValue, vi.fn()));

    expect(result.current.text).toBe('null');
    expect(result.current.isValid).toBe(false);
  });

  test('passes parsed object values to the parent', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => usePluginSettings({}, onChange));

    act(() => result.current.onChangeText('{"greeting":"hello"}'));

    expect(result.current.isValid).toBe(true);
    expect(onChange).toHaveBeenCalledWith({ greeting: 'hello' });
  });

  test('discard restores the object and clears an invalid draft', () => {
    const { result } = renderHook(() => usePluginSettings({ saved: true }, vi.fn()));

    act(() => result.current.onChangeText('{'));
    act(() => result.current.reset({ saved: true }));

    expect(result.current.isValid).toBe(true);
    expect(JSON.parse(result.current.text)).toEqual({ saved: true });
  });

  test('updates JSON text after a form value changes', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => usePluginSettings({}, onChange));

    act(() => result.current.onChangeValue({ known: 1, unknown: 'keep' }));

    expect(JSON.parse(result.current.text)).toEqual({ known: 1, unknown: 'keep' });
    expect(onChange).toHaveBeenCalledWith({ known: 1, unknown: 'keep' });
  });
});
