import { DeploymentTryOutI18nKey } from '@/src/constants/i18n';
import { DeploymentInterfaceType } from '@/src/models/dial/interfaces';

/** The interfaces Try out can call, in the order they are offered. */
export const TRY_OUT_INTERFACES: DeploymentInterfaceType[] = [
  DeploymentInterfaceType.OpenAIChatCompletions,
  DeploymentInterfaceType.OpenAIResponses,
  DeploymentInterfaceType.AnthropicMessages,
  DeploymentInterfaceType.OpenAIEmbeddings,
];

/**
 * How Core names, in a deployment's reported `interfaces`, what Try out can call. Core reports `chat` for a
 * deployment that serves chat completions through its legacy endpoint and `openaiChatCompletions` for one that
 * declares the interface; likewise `embedding` and `openaiEmbeddings` for an embeddings model.
 */
export const REPORTED_INTERFACE_TYPES: Record<string, DeploymentInterfaceType> = {
  chat: DeploymentInterfaceType.OpenAIChatCompletions,
  [DeploymentInterfaceType.OpenAIChatCompletions]: DeploymentInterfaceType.OpenAIChatCompletions,
  [DeploymentInterfaceType.OpenAIResponses]: DeploymentInterfaceType.OpenAIResponses,
  [DeploymentInterfaceType.AnthropicMessages]: DeploymentInterfaceType.AnthropicMessages,
  embedding: DeploymentInterfaceType.OpenAIEmbeddings,
  [DeploymentInterfaceType.OpenAIEmbeddings]: DeploymentInterfaceType.OpenAIEmbeddings,
};

/** The names Core gives, in a deployment's reported `interfaces`, to what Try out cannot call. */
export const REPORTED_MCP_INTERFACE = 'mcp';
export const REPORTED_CUSTOM_UI_INTERFACE = 'custom_ui';

export const TRY_OUT_INTERFACE_LABELS: Partial<Record<DeploymentInterfaceType, DeploymentTryOutI18nKey>> = {
  [DeploymentInterfaceType.OpenAIChatCompletions]: DeploymentTryOutI18nKey.InterfaceChatCompletions,
  [DeploymentInterfaceType.OpenAIResponses]: DeploymentTryOutI18nKey.InterfaceResponses,
  [DeploymentInterfaceType.AnthropicMessages]: DeploymentTryOutI18nKey.InterfaceMessages,
  [DeploymentInterfaceType.OpenAIEmbeddings]: DeploymentTryOutI18nKey.InterfaceEmbeddings,
};

/** Anthropic's Messages API requires a token ceiling on every request. */
export const MESSAGES_DEFAULT_MAX_TOKENS = 1024;

/** The header that names the budget paying for a call. */
export const BUDGET_HEADER = 'X-DIAL-BUDGET';
/**
 * The Budget select's value for "no budget". Not empty, because the kit's `Select` treats an empty value as nothing
 * selected and shows its placeholder; and never a budget id, which always has a cost object and a `/`.
 */
export const NO_BUDGET_OPTION_VALUE = '__no-budget__';

/** Set on a route response that carries Core's answer and a Grafana link to its trace. */
export const TRY_OUT_TRACE_URL_HEADER = 'x-try-out-trace-url';
/** Set on a route response whose Core answer carried a valid `traceparent`, whether or not Grafana is configured. */
export const TRY_OUT_TRACE_ID_HEADER = 'x-try-out-trace-id';
/** Set on a route response the route produced itself, so it is not mistaken for Core's own status. */
export const TRY_OUT_PROXY_ERROR_HEADER = 'x-try-out-proxy-error';
