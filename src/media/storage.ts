import {
  DEFAULT_MEDIA_CONFIG,
  type MediaConfig,
} from "@/media/types";

const MEDIA_CONFIG_KEY = "ai-chat-tester:media-config";
const MEDIA_KEY_STORAGE = "ai-chat-tester:media-api-key";

export function loadMediaConfig(chatApiKey?: string): MediaConfig {
  try {
    const raw = localStorage.getItem(MEDIA_CONFIG_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<MediaConfig>) : {};
    const config: MediaConfig = {
      ...DEFAULT_MEDIA_CONFIG,
      ...parsed,
      apiKey: "",
    };
    config.apiKey =
      localStorage.getItem(MEDIA_KEY_STORAGE) ||
      sessionStorage.getItem(MEDIA_KEY_STORAGE) ||
      chatApiKey ||
      "";
    return config;
  } catch {
    return {
      ...DEFAULT_MEDIA_CONFIG,
      apiKey: chatApiKey || "",
    };
  }
}

export function saveMediaConfig(config: MediaConfig): void {
  const { apiKey, ...rest } = config;
  localStorage.setItem(MEDIA_CONFIG_KEY, JSON.stringify(rest));
  if (apiKey) {
    sessionStorage.setItem(MEDIA_KEY_STORAGE, apiKey);
  }
}
