import { asText } from "@/lib/streamText";
import { mapMessagesForOpenAI } from "@/lib/multimodal";
import { resolveAzureOpenAIUrl } from "@/lib/resolveUrl";
import type { BuiltRequest, ChatAdapter, ParsedCompletion, StreamDelta } from "./types";
import { openaiStyleUsage } from "./types";

function withApiVersion(url: string, apiVersion: string): string {
  try {
    const u = new URL(url);
    if (!u.searchParams.has("api-version")) {
      u.searchParams.set("api-version", apiVersion);
    }
    return u.toString();
  } catch {
    const join = url.includes("?") ? "&" : "?";
    return url.includes("api-version=")
      ? url
      : `${url}${join}api-version=${encodeURIComponent(apiVersion)}`;
  }
}

export const azureOpenAIAdapter: ChatAdapter = {
  id: "azure_openai",
  label: "Azure OpenAI",
  streamFormat: "sse",

  buildRequest(config, messages, extraHeaders): BuiltRequest {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...extraHeaders,
    };
    if (config.apiKey) {
      headers["api-key"] = config.apiKey;
    }

    const body: Record<string, unknown> = {
      messages: mapMessagesForOpenAI(messages),
      temperature: config.temperature,
      max_tokens: config.maxTokens,
      top_p: config.topP,
      stream: config.stream,
    };
    if (config.model) body.model = config.model;

    return {
      url: withApiVersion(
        resolveAzureOpenAIUrl(config.apiUrl),
        config.azureApiVersion || "2024-10-21",
      ),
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
