import type { ApiConfig, ApiMessage } from "@/types";

export function parseCustomHeaders(raw: string): Record<string, string> {
  const headers: Record<string, string> = {};
  const trimmed = raw.trim();
  if (!trimmed) return headers;

  if (trimmed.startsWith("{")) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      for (const [k, v] of Object.entries(obj)) {
        if (typeof v === "string") headers[k] = v;
        else if (v != null) headers[k] = String(v);
      }
      return headers;
    } catch {
      // fall through to line parser
    }
  }

  for (const line of trimmed.split("\n")) {
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    if (key) headers[key] = value;
  }
  return headers;
}

export function buildApiMessages(
  systemPrompt: string,
  history: ApiMessage[],
): ApiMessage[] {
  const messages: ApiMessage[] = [];
  const system = systemPrompt.trim();
  if (system) {
    messages.push({ role: "system", content: system });
  }
  messages.push(...history);
  return messages;
}

export function applyBodyTemplate(
  template: string,
  config: ApiConfig,
  messages: ApiMessage[],
): Record<string, unknown> {
  const replaced = template
    .replaceAll("{{model}}", escapeJsonString(config.model))
    .replaceAll("{{temperature}}", String(config.temperature))
    .replaceAll("{{max_tokens}}", String(config.maxTokens))
    .replaceAll("{{top_p}}", String(config.topP))
    .replaceAll("{{stream}}", String(config.stream));

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(replaced) as Record<string, unknown>;
  } catch {
    throw new Error("Body 模板 JSON 无效");
  }

  parsed.messages = messages;
  parsed.model = config.model;
  parsed.temperature = config.temperature;
  parsed.max_tokens = config.maxTokens;
  parsed.top_p = config.topP;
  parsed.stream = config.stream;
  return parsed;
}

function escapeJsonString(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll('"', '\\"')
    .replaceAll("\n", "\\n")
    .replaceAll("\r", "\\r")
    .replaceAll("\t", "\\t");
}

export function redactHeaders(
  headers: Record<string, string>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    const lower = k.toLowerCase();
    if (
      lower === "authorization" ||
      lower.includes("api-key") ||
      lower.includes("apikey") ||
      lower.includes("secret")
    ) {
      out[k] = v.startsWith("Bearer ")
        ? `Bearer ${maskMiddle(v.slice(7))}`
        : maskMiddle(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function redactForLog(value: unknown): unknown {
  if (typeof value === "string") {
    if (value.startsWith("data:") && value.length > 120) {
      return `${value.slice(0, 48)}…(base64 ${value.length} chars)`;
    }
    return value;
  }
  if (Array.isArray(value)) return value.map(redactForLog);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = redactForLog(v);
    }
    return out;
  }
  return value;
}

export function redactUrl(url: string): string {
  try {
    const u = new URL(url);
    for (const key of ["key", "api_key", "apiKey", "access_token"]) {
      if (u.searchParams.has(key)) u.searchParams.set(key, "****");
    }
    return u.toString();
  } catch {
    return url.replace(
      /([?&](?:key|api_key|apiKey|access_token)=)[^&]+/gi,
      "$1****",
    );
  }
}

function maskMiddle(value: string): string {
  if (!value) return "";
  if (value.length <= 8) return "****";
  return `${value.slice(0, 4)}…${value.slice(-4)}`;
}
