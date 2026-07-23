import { createId } from "@/adapters/types";
import { getPreset } from "@/adapters/presets";
import { loadConfig } from "@/lib/storage";
import {
  ACTIVE_CONVERSATION_KEY,
  CONVERSATIONS_STORAGE_KEY,
  DEFAULT_CONFIG,
  normalizeApiType,
  type ApiConfig,
  type ChatMessage,
  type Conversation,
} from "@/types";

export const DEFAULT_CONVERSATION_TITLE = "新对话";

export function generateTitle(firstUserText: string): string {
  const t = firstUserText.replace(/\s+/g, " ").trim();
  if (!t) return DEFAULT_CONVERSATION_TITLE;
  return t.length > 28 ? `${t.slice(0, 28)}…` : t;
}

export function cloneConfig(config?: Partial<ApiConfig> | null): ApiConfig {
  const raw = config ?? DEFAULT_CONFIG;
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    apiType: normalizeApiType(raw.apiType),
    providerPreset: raw.providerPreset ?? DEFAULT_CONFIG.providerPreset,
    azureApiVersion: raw.azureApiVersion ?? DEFAULT_CONFIG.azureApiVersion,
    apiKey: typeof raw.apiKey === "string" ? raw.apiKey : "",
    rememberKey: Boolean(raw.rememberKey),
    stream: raw.stream ?? DEFAULT_CONFIG.stream,
    useBodyTemplate: Boolean(raw.useBodyTemplate),
    visionIsolateTurn: raw.visionIsolateTurn ?? DEFAULT_CONFIG.visionIsolateTurn,
  };
}

export function createEmptyConversation(config?: ApiConfig): Conversation {
  const now = Date.now();
  return {
    id: createId(),
    title: DEFAULT_CONVERSATION_TITLE,
    messages: [],
    config: cloneConfig(config ?? loadConfig()),
    createdAt: now,
    updatedAt: now,
  };
}

export function loadConversations(): {
  conversations: Conversation[];
  activeId: string;
} {
  try {
    const fallbackConfig = loadConfig();
    const raw = localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as Conversation[]) : [];
    const normalized = Array.isArray(list)
      ? list
          .filter((c) => c && typeof c.id === "string")
          .map((c) => ({
            id: c.id,
            title: c.title || DEFAULT_CONVERSATION_TITLE,
            messages: Array.isArray(c.messages) ? c.messages : [],
            config: cloneConfig(
              (c as Conversation & { config?: ApiConfig }).config ??
                fallbackConfig,
            ),
            createdAt: c.createdAt ?? Date.now(),
            updatedAt: c.updatedAt ?? Date.now(),
          }))
      : [];

    let activeId = localStorage.getItem(ACTIVE_CONVERSATION_KEY) ?? "";
    if (!normalized.length) {
      const first = createEmptyConversation(fallbackConfig);
      return { conversations: [first], activeId: first.id };
    }
    if (!normalized.some((c) => c.id === activeId)) {
      activeId = normalized[0]!.id;
    }
    return { conversations: normalized, activeId };
  } catch {
    const first = createEmptyConversation();
    return { conversations: [first], activeId: first.id };
  }
}

export function saveConversations(
  conversations: Conversation[],
  activeId: string,
): void {
  localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(conversations));
  localStorage.setItem(ACTIVE_CONVERSATION_KEY, activeId);
}

export function withUpdatedTitle(
  conv: Conversation,
  messages: ChatMessage[],
): Conversation {
  const firstUser = messages.find((m) => m.role === "user");
  let title = conv.title || DEFAULT_CONVERSATION_TITLE;
  if (!messages.length) {
    title = DEFAULT_CONVERSATION_TITLE;
  } else if (firstUser && title === DEFAULT_CONVERSATION_TITLE) {
    title = generateTitle(firstUser.content);
  }

  return {
    ...conv,
    title,
    messages,
    updatedAt: Date.now(),
  };
}

export function configSummary(config: ApiConfig): string {
  const preset = getPreset(config.providerPreset);
  const name = preset?.label ?? config.providerPreset ?? config.apiType;
  const model = config.model || "未设模型";
  return `${name} · ${model}`;
}
