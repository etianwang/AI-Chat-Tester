import type { ApiMessage, TokenUsage } from "@/types";
import { toGeminiParts } from "@/lib/multimodal";
import { resolveGeminiBaseUrl } from "@/lib/resolveUrl";
import type {
  BuiltRequest,
  ChatAdapter,
  ParsedCompletion,
  StreamDelta,
} from "./types";

function geminiUsage(data: unknown): TokenUsage | null {
  if (!data || typeof data !== "object") return null;
  const meta = (data as { usageMetadata?: Record<string, number> })
    .usageMetadata;
  if (!meta) return null;
  return {
    promptTokens: meta.promptTokenCount ?? 0,
    completionTokens: meta.candidatesTokenCount ?? 0,
    totalTokens: meta.totalTokenCount ?? 0,
  };
}

function toGeminiContents(messages: ApiMessage[]) {
  const systemParts: string[] = [];
  const contents: Array<{
    role: string;
    parts: Array<Record<string, unknown>>;
  }> = [];

  for (const m of messages) {
    if (m.role === "system") {
      systemParts.push(m.content);
      continue;
    }
    contents.push({
      role: m.role === "assistant" ? "model" : "user",
      parts: toGeminiParts(m.content, m.attachments),
    });
  }

  return {
    systemInstruction: systemParts.length
      ? { parts: [{ text: systemParts.join("\n") }] }
      : undefined,
    contents,
  };
}

function buildGeminiUrl(base: string, model: string, stream: boolean): string {
  const trimmed = resolveGeminiBaseUrl(base);
  const action = stream ? "streamGenerateContent" : "generateContent";
  // If user already pasted a full endpoint, use as-is (append alt=sse for stream).
  if (trimmed.includes(":generateContent") || trimmed.includes(":streamGenerateContent")) {
    if (stream && !trimmed.includes("alt=sse")) {
      return trimmed.includes("?")
        ? `${trimmed}&alt=sse`
        : `${trimmed}?alt=sse`;
    }
    return trimmed;
  }
  const path = `${trimmed}/models/${encodeURIComponent(model)}:${action}`;
  return stream ? `${path}?alt=sse` : path;
}

export const geminiAdapter: ChatAdapter = {
  id: "gemini",
  label: "Google Gemini",
  streamFormat: "sse",

  buildRequest(config, messages, extraHeaders): BuiltRequest {
    const { systemInstruction, contents } = toGeminiContents(messages);
    let url = buildGeminiUrl(config.apiUrl, config.model, config.stream);
    if (config.apiKey) {
      url += url.includes("?") ? `&key=${encodeURIComponent(config.apiKey)}` : `?key=${encodeURIComponent(config.apiKey)}`;
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...extraHeaders,
    };

    const body: Record<string, unknown> = {
      contents,
      generationConfig: {
        temperature: config.temperature,
        maxOutputTokens: config.maxTokens,
        topP: config.topP,
      },
    };
    if (systemInstruction) body.systemInstruction = systemInstruction;

    return { url, method: "POST", headers, body };
  },

  parseResponse(data): ParsedCompletion {
    const content =
      (
        data as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        }
      ).candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("") ?? "";
    return { content, usage: geminiUsage(data), raw: data };
  },

  parseStreamChunk(data): StreamDelta {
    return {
      text:
        (
          data as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string }> };
            }>;
          }
        ).candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join("") ?? "",
    };
  },

  extractUsage: geminiUsage,
};
