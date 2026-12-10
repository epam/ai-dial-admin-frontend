import { render } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import JsonEditorBase from '../JsonEditorBase';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let capturedEditorProps: any;

vi.mock('@/src/components/Common/MonacoEditor/Editor', () => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  default: (props: any) => {
    capturedEditorProps = props;
    return <div role="textbox" aria-label="monaco-editor-mock" />;
  },
}));

const buildMonaco = () => ({
  json: { jsonDefaults: { setDiagnosticsOptions: vi.fn() } },
});

describe('JsonEditorBase', () => {
  beforeEach(() => {
    capturedEditorProps = undefined;
  });

  test('invokes onBeforeMount with the Monaco instance', () => {
    const onBeforeMount = vi.fn();
    render(<JsonEditorBase value="{}" onChange={vi.fn()} onBeforeMount={onBeforeMount} />);

    const monaco = buildMonaco();
    capturedEditorProps.beforeMount(monaco);

    expect(onBeforeMount).toHaveBeenCalledWith(monaco);
  });

  test('leaves the editor theme to the shared wrapper', () => {
    render(<JsonEditorBase value="{}" onChange={vi.fn()} />);

    expect(capturedEditorProps.theme).toBeUndefined();
  });

  test('registers JSON diagnostics for the default json language', () => {
    render(<JsonEditorBase value="{}" onChange={vi.fn()} />);

    const monaco = buildMonaco();
    capturedEditorProps.beforeMount(monaco);

    expect(monaco.json.jsonDefaults.setDiagnosticsOptions).toHaveBeenCalled();
  });

  test('does not register JSON diagnostics for a non-json language', () => {
    render(<JsonEditorBase value="" onChange={vi.fn()} language="sql" />);

    const monaco = buildMonaco();
    capturedEditorProps.beforeMount(monaco);

    expect(monaco.json.jsonDefaults.setDiagnosticsOptions).not.toHaveBeenCalled();
  });
});
