import type { ApiType } from "@/types";

function trimTrailingSlashes(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

function pathnameOf(url: string): string {
  try {
    return new URL(url).pathname.replace(/\/+$/, "") || "/";
  } catch {
    const noQuery = url.split("?")[0] ?? url;
    const idx = noQuery.indexOf("/", noQuery.indexOf("//") + 2);
    if (idx < 0) return "/";
    return noQuery.slice(idx).replace(/\/+$/, "") || "/";
  }
}

function endsWithPath(url: string, suffix: string): boolean {
  const path = pathnameOf(url).toLowerCase();
  const s = suffix.toLowerCase().replace(/\/+$/, "");
  return path === s || path.endsWith(s);
}

function joinUrl(base: string, suffix: string): string {
  const b = trimTrailingSlashes(base);
  const s = suffix.startsWith("/") ? suffix : `/${suffix}`;
  return `${b}${s}`;
}

/** OpenAI Chat Completions：补全到 …/chat/completions */
export function resolveOpenAIChatUrl(apiUrl: string): string {
  const base = trimTrailingSlashes(apiUrl);
  if (!base) return base;
  if (endsWithPath(base, "/chat/completions")) return base;

  const path = pathnameOf(base);
  // …/v1 或 …/compatible-mode/v1 或 …/api/v3 等版本根
  if (/\/(compatible-mode\/)?v\d+$/i.test(path) || /\/api\/v\d+$/i.test(path) || /\/paas\/v\d+$/i.test(path)) {
    return joinUrl(base, "/chat/completions");
  }
  if (path === "/") {
    return joinUrl(base, "/v1/chat/completions");
  }
  return base;
}

/** OpenAI Responses：补全到 …/responses */
export function resolveOpenAIResponsesUrl(apiUrl: string): string {
  const base = trimTrailingSlashes(apiUrl);
  if (!base) return base;
  if (endsWithPath(base, "/responses")) return base;

  const path = pathnameOf(base);
  if (/\/v\d+$/i.test(path)) {
    return joinUrl(base, "/responses");
  }
  if (path === "/") {
    return joinUrl(base, "/v1/responses");
  }
  return base;
}

/** Anthropic Messages：补全到 …/v1/messages */
export function resolveAnthropicUrl(apiUrl: string): string {
  const base = trimTrailingSlashes(apiUrl);
  if (!base) return base;
  if (endsWithPath(base, "/messages") || /\/v\d+\/messages$/i.test(pathnameOf(base))) {
    return base;
  }
  const path = pathnameOf(base);
  if (/\/v\d+$/i.test(path)) {
    return joinUrl(base, "/messages");
  }
  if (path === "/") {
    return joinUrl(base, "/v1/messages");
  }
  return base;
}

/** Ollama：补全到 …/api/chat */
export function resolveOllamaUrl(apiUrl: string): string {
  const base = trimTrailingSlashes(apiUrl);
  if (!base) return base;
  if (endsWithPath(base, "/api/chat")) return base;

  const path = pathnameOf(base);
  if (path === "/api") {
    return joinUrl(base, "/chat");
  }
  if (path === "/") {
    return joinUrl(base, "/api/chat");
  }
  return base;
}

/**
 * Gemini 基础地址：补全 /v1beta；完整 generateContent URL 原样返回。
 * 模型路径由 adapter 再拼。
 */
export function resolveGeminiBaseUrl(apiUrl: string): string {
  const base = trimTrailingSlashes(apiUrl);
  if (!base) return base;
  if (
    base.includes(":generateContent") ||
    base.includes(":streamGenerateContent")
  ) {
    return base;
  }
  const path = pathnameOf(base);
  if (/\/v\d+beta$/i.test(path) || /\/v\d+$/i.test(path)) {
    return base;
  }
  if (path === "/") {
    return joinUrl(base, "/v1beta");
  }
  return base;
}

/**
 * Azure：若已有 deployments/{name} 但缺 chat/completions 则补上。
 * 裸资源域名无法推断部署名，保持原样。
 */
export function resolveAzureOpenAIUrl(apiUrl: string): string {
  const base = trimTrailingSlashes(apiUrl.split("?")[0] ?? apiUrl);
  if (!base) return base;
  if (endsWithPath(base, "/chat/completions")) {
    return trimTrailingSlashes(apiUrl);
  }
  const path = pathnameOf(base);
  if (/\/deployments\/[^/]+$/i.test(path)) {
    return joinUrl(base, "/chat/completions");
  }
  return trimTrailingSlashes(apiUrl);
}

export function resolveProtocolUrl(
  apiType: ApiType,
  apiUrl: string,
): string {
  switch (apiType) {
    case "openai_chat":
      return resolveOpenAIChatUrl(apiUrl);
    case "openai_responses":
      return resolveOpenAIResponsesUrl(apiUrl);
    case "anthropic_messages":
      return resolveAnthropicUrl(apiUrl);
    case "ollama":
      return resolveOllamaUrl(apiUrl);
    case "gemini":
      return resolveGeminiBaseUrl(apiUrl);
    case "azure_openai":
      return resolveAzureOpenAIUrl(apiUrl);
    default:
      return trimTrailingSlashes(apiUrl);
  }
}
