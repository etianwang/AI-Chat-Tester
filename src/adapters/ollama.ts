import type { TokenUsage } from "@/types";
import { mapMessagesForOpenAI } from "@/lib/multimodal";
import { resolveOllamaUrl } from "@/lib/resolveUrl";
import type {
  BuiltRequest,
  ChatAdapter,
  ParsedCompletion,
  StreamDelta,
} from "./types";

function ollamaUsage(data: unknown): TokenUsage | null {
  if (!data || typeof data !== "object") return null;
  const obj = data as {
    prompt_eval_count?: number;
    eval_count?: number;
  };
  if (obj.prompt_eval_count == null && obj.eval_count == null) return null;
  const prompt = obj.prompt_eval_count ?? 0;
  const completion = obj.eval_count ?? 0;
  return {
    promptTokens: prompt,
    completionTokens: completion,
    totalTokens: prompt + completion,
  };
}

export const ollamaAdapter: ChatAdapter = {
  id: "ollama",
  label: "Ollama",
  streamFormat: "ndjson",

  buildRequest(config, messages, extraHeaders): BuiltRequest {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...extraHeaders,
    };

    const body: Record<string, unknown> = {
      model: config.model,
      // Ollama 新版本可接受 images；OpenAI 兼容形态更通用
      messages: mapMessagesForOpenAI(messages),
      stream: config.stream,
      options: {
        temperature: config.temperature,
        num_predict: config.maxTokens,
        top_p: config.topP,
      },
    };

    return {
      url: resolveOllamaUrl(config.apiUrl),
      method: "POST",
      headers,
      body,
    };
  },

  parseResponse(data): ParsedCompletion {
    const content =
      (data as { message?: { content?: string } }).message?.content ?? "";
    return { content, usage: ollamaUsage(data), raw: data };
  },

  parseStreamChunk(data): StreamDelta {
    return {
      text: (data as { message?: { content?: string } }).message?.content ?? "",
    };
  },

  extractUsage: ollamaUsage,
};
