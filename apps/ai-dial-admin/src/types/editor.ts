import type { editor } from 'monaco-editor';

export type JSONEditorError = editor.IMarker;
export type JSONEditorThemeConfig = editor.IStandaloneThemeData;
export type EditorOptions = editor.IDiffEditorConstructionOptions;

export interface JSONEditorErrorNotification extends JSONEditorError {
  id: string;
}

export interface JsonEditorOwnedError extends JSONEditorError {
  editorId: string;
}

export enum EDITOR_THEMES {
  dark = 'dark',
  light = 'light',
}

export interface EditorTheme {
  name: string;
  data: JSONEditorThemeConfig;
}
