import { PluginProvider } from '@/src/models/dial/plugin-provider';

export interface PluginCreateEntity {
  name?: string;
  pluginId?: string;
  settings?: Record<string, unknown>;
}

export interface PluginProvidersState {
  providers: PluginProvider[];
  isLoading: boolean;
  hasError: boolean;
}

export interface PluginSettingsDraft {
  text: string;
  isValid: boolean;
  hasInvalidDraft: boolean;
  onChangeText: (text: string) => void;
  onChangeValue: (value: Record<string, unknown>) => void;
  reset: (value?: Record<string, unknown>) => void;
}
