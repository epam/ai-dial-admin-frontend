export enum PluginTarget {
  Model = 'model',
  Application = 'application',
  Router = 'router',
  Translator = 'translator',
}

export interface PluginProvider {
  id: string;
  targets: string[];
  description?: string;
  directory?: string;
  version?: string;
  settingsSchema?: Record<string, unknown>;
}
