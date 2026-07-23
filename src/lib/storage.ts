import {
  CONFIG_STORAGE_KEY,
  DEFAULT_CONFIG,
  KEY_STORAGE_KEY,
  normalizeApiType,
  type ApiConfig,
} from "@/types";

function sanitizeConfig(raw: Partial<ApiConfig> & { apiType?: string }): ApiConfig {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    apiType: normalizeApiType(raw.apiType),
    providerPreset: raw.providerPreset ?? DEFAULT_CONFIG.providerPreset,
    azureApiVersion: raw.azureApiVersion ?? DEFAULT_CONFIG.azureApiVersion,
    apiKey: "",
    rememberKey: Boolean(raw.rememberKey),
    stream: raw.stream ?? DEFAULT_CONFIG.stream,
    useBodyTemplate: Boolean(raw.useBodyTemplate),
    visionIsolateTurn: raw.visionIsolateTurn ?? DEFAULT_CONFIG.visionIsolateTurn,
  };
}

export function loadConfig(): ApiConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    const parsed = raw
      ? (JSON.parse(raw) as Partial<ApiConfig> & { apiType?: string })
      : {};
    const config = sanitizeConfig(parsed);

    if (config.rememberKey) {
      config.apiKey = localStorage.getItem(KEY_STORAGE_KEY) ?? "";
    } else {
      config.apiKey = sessionStorage.getItem(KEY_STORAGE_KEY) ?? "";
    }
    return config;
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveConfig(config: ApiConfig): void {
  const { apiKey, ...rest } = config;
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(rest));

  if (config.rememberKey) {
    localStorage.setItem(KEY_STORAGE_KEY, apiKey);
    sessionStorage.removeItem(KEY_STORAGE_KEY);
  } else {
    sessionStorage.setItem(KEY_STORAGE_KEY, apiKey);
    localStorage.removeItem(KEY_STORAGE_KEY);
  }
}

export function clearStoredConfig(): void {
  localStorage.removeItem(CONFIG_STORAGE_KEY);
  localStorage.removeItem(KEY_STORAGE_KEY);
  sessionStorage.removeItem(KEY_STORAGE_KEY);
}
