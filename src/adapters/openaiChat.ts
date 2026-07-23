import { asText } from "@/lib/streamText";
import { mapMessagesForOpenAI } from "@/lib/multimodal";
import { resolveOpenAIChatUrl } from "@/lib/resolveUrl";
import type { ApiConfig, ApiMessage } from "@/types";
import { applyBodyTemplate } from "@/lib/request";
import type {
  BuiltRequest,
  ChatAdapter,
  ParsedCompletion,
  StreamDelta,
} from "./types";
import { openaiStyleUsage } from "./types";

function buildDefaultBody(
  config: ApiConfig,
  messages: ApiMessage[],
): Record<string, unknown> {
  return {
    model: config.model,
    messages: mapMessagesForOpenAI(messages),
    temperature: config.temperature,
    max_tokens: config.maxTokens,
    top_p: config.topP,
    stream: config.stream,
  };
}

export const openaiChatAdapter: ChatAdapter = {
  id: "openai_chat",
  label: "OpenAI Chat Completions",
  streamFormat: "sse",

  buildRequest(config, messages, extraHeaders): BuiltRequest {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...extraHeaders,
    };
    if (config.apiKey) {
      headers.Authorization = `Bearer ${config.apiKey}`;
    }

    const mapped = mapMessagesForOpenAI(messages);
    const body = config.useBodyTemplate
      ? applyBodyTemplate(config.bodyTemplate, config, messages)
      : buildDefaultBody(config, messages);

    if (config.useBodyTemplate) {
      body.messages = mapped;
    }

    return {
      url: resolveOpenAIChatUrl(config.apiUrl),
      method: "POST",
      headers,
      body,
    };
  },

  parseResponse(data): ParsedCompletion {
    const content =
      (
        data as {
          choices?: Array<{ message?: { content?: string } }>;
        }
      ).choices?.[0]?.message?.content ?? "";
    return { content, usage: openaiStyleUsage(data), raw: data };
  },

  parseStreamChunk(data): StreamDelta {
    return {
      text: asText(
        (
          data as {
            choices?: Array<{ delta?: { content?: unknown } }>;
          }
        ).choices?.[0]?.delta?.content,
      ),
    };
  },

  extractUsage: openaiStyleUsage,
};

/** @deprecated alias */
export const chatCompletionsAdapter = openaiChatAdapter;
