export type ApiType =
  | "openai_chat"
  | "openai_responses"
  | "anthropic_messages"
  | "gemini"
  | "azure_openai"
  | "ollama";

/** @deprecated legacy storage value */
export type LegacyApiType = "chat_completions";

export interface ApiConfig {
  apiUrl: string;
  apiKey: string;
  model: string;
  apiType: ApiType;
  providerPreset: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  stream: boolean;
  systemPrompt: string;
  rememberKey: boolean;
  customHeaders: string;
  useBodyTemplate: boolean;
  bodyTemplate: string;
  /** Azure OpenAI api-version query */
  azureApiVersion: string;
  /**
   * 含图片/视频时，请求只带 system + 当前用户消息（避免多轮+大图被中转静默丢弃）
   */
  visionIsolateTurn: boolean;
}

export const DEFAULT_BODY_TEMPLATE = `{
  "model": "{{model}}",
  "messages": [],
  "temperature": {{temperature}},
  "max_tokens": {{max_tokens}},
  "top_p": {{top_p}},
  "stream": {{stream}}
}`;

export const DEFAULT_CONFIG: ApiConfig = {
  apiUrl: "https://api.openai.com/v1/chat/completions",
  apiKey: "",
  model: "gpt-4.1",
  apiType: "openai_chat",
  providerPreset: "openai_chat",
  temperature: 0.7,
  maxTokens: 2048,
  topP: 1,
  stream: true,
  systemPrompt: "You are a helpful assistant.",
  rememberKey: false,
  customHeaders: "",
  useBodyTemplate: false,
  bodyTemplate: DEFAULT_BODY_TEMPLATE,
  azureApiVersion: "2024-10-21",
  visionIsolateTurn: true,
};

export type ChatRole = "system" | "user" | "assistant";

export type AttachmentKind = "image" | "video" | "file";

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: AttachmentKind;
  /** data:...;base64,... */
  dataUrl: string;
}

export interface ChatMessage {
  id: string;
  role: Exclude<ChatRole, "system">;
  content: string;
  attachments?: ChatAttachment[];
  /** Anthropic extended thinking 等 */
  thinking?: string;
  createdAt: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  /** 每个对话独立的 API 配置 */
  config: ApiConfig;
  createdAt: number;
  updatedAt: number;
}

export interface ApiMessage {
  role: ChatRole;
  content: string;
  attachments?: ChatAttachment[];
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface RequestLogEntry {
  id: string;
  method: string;
  url: string;
  headers: Record<string, string>;
  body: unknown;
  status: number | null;
  latencyMs: number | null;
  response: unknown;
  usage: TokenUsage | null;
  error: string | null;
  createdAt: number;
}

export const CONFIG_STORAGE_KEY = "ai-chat-tester:config";
export const KEY_STORAGE_KEY = "ai-chat-tester:apiKey";
export const CONVERSATIONS_STORAGE_KEY = "ai-chat-tester:conversations";
export const ACTIVE_CONVERSATION_KEY = "ai-chat-tester:activeConversationId";

export function normalizeApiType(raw: string | undefined): ApiType {
  if (raw === "chat_completions") return "openai_chat";
  const allowed: ApiType[] = [
    "openai_chat",
    "openai_responses",
    "anthropic_messages",
    "gemini",
    "azure_openai",
    "ollama",
  ];
  if (raw && (allowed as string[]).includes(raw)) return raw as ApiType;
  return "openai_chat";
}
