import type { ApiMessage, ChatAttachment, TokenUsage } from "@/types";
import { asText } from "@/lib/streamText";
import { mapMessagesForAnthropic } from "@/lib/multimodal";
import { resolveAnthropicUrl } from "@/lib/resolveUrl";
import type {
  BuiltRequest,
  ChatAdapter,
  ParsedCompletion,
  StreamDelta,
} from "./types";

function splitSystem(messages: ApiMessage[]): {
  system: string | undefined;
  msgs: Array<{
    role: "user" | "assistant";
    content: string;
    attachments?: ChatAttachment[];
  }>;
} {
  let system: string | undefined;
  const msgs: Array<{
    role: "user" | "assistant";
    content: string;
    attachments?: ChatAttachment[];
  }> = [];
  for (const m of messages) {
    if (m.role === "system") {
      system = system ? `${system}\n${m.content}` : m.content;
    } else {
      msgs.push({
        role: m.role,
        content: m.content,
        attachments: m.attachments,
      });
    }
  }
  return { system, msgs };
}

function anthropicUsage(data: unknown): TokenUsage | null {
  if (!data || typeof data !== "object") return null;
  const usage = (data as { usage?: Record<string, number> }).usage;
  if (!usage) return null;
  const prompt = usage.input_tokens ?? 0;
  const completion = usage.output_tokens ?? 0;
  return {
    promptTokens: prompt,
    completionTokens: completion,
    totalTokens: prompt + completion,
  };
}

export function extractAnthropicContent(data: unknown): {
  content: string;
  thinking: string;
} {
  const blocks =
    (
      data as {
        content?: Array<{
          type?: string;
          text?: string;
          thinking?: string;
        }>;
      }
    ).content ?? [];

  const thinking = blocks
    .filter((c) => c.type === "thinking")
    .map((c) => c.thinking ?? "")
    .join("");
  const content = blocks
    .filter((c) => c.type === "text")
    .map((c) => c.text ?? "")
    .join("");

  return { content, thinking };
}

export const anthropicAdapter: ChatAdapter = {
  id: "anthropic_messages",
  label: "Anthropic Messages",
  streamFormat: "sse",

  buildRequest(config, messages, extraHeaders): BuiltRequest {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "anthropic-version": "2023-06-01",
      ...extraHeaders,
    };
    if (config.apiKey) {
      headers["x-api-key"] = config.apiKey;
    }

    const { system, msgs } = splitSystem(messages);
    const body: Record<string, unknown> = {
      model: config.model,
      max_tokens: config.maxTokens,
      temperature: config.temperature,
      top_p: config.topP,
      messages: mapMessagesForAnthropic(msgs),
      stream: config.stream,
    };
    if (system) body.system = system;

    return {
      url: resolveAnthropicUrl(config.apiUrl),
      method: "POST",
      headers,
      body,
    };
  },

  parseResponse(data): ParsedCompletion {
    const { content, thinking } = extractAnthropicContent(data);
    return {
      content,
      thinking: thinking || undefined,
      usage: anthropicUsage(data),
      raw: data,
    };
  },

  parseStreamChunk(data): StreamDelta {
    const obj = data as {
      type?: string;
      delta?: {
        type?: string;
        text?: unknown;
        thinking?: unknown;
        content?: unknown;
      };
      choices?: Array<{ delta?: { content?: unknown } }>;
    };

    // Anthropic 原生 SSE
    if (obj.type === "content_block_delta" && obj.delta) {
      const d = obj.delta;
      if (d.type === "thinking_delta" || d.thinking != null) {
        const thinking = asText(d.thinking);
        if (thinking) return { thinking };
      }
      if (d.type === "text_delta" || d.text != null || d.content != null) {
        const text = asText(d.text ?? d.content);
        if (text) return { text };
      }
      return {};
    }

    // 不少中转在 /v1/messages 上仍推 OpenAI 兼容 SSE
    const openaiText = asText(obj.choices?.[0]?.delta?.content);
    if (openaiText) return { text: openaiText };

    return {};
  },

  extractUsage: anthropicUsage,
};
