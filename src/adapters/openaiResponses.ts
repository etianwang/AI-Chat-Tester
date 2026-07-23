import type { ApiMessage } from "@/types";
import { toOpenAICompatibleContent } from "@/lib/multimodal";
import { resolveOpenAIResponsesUrl } from "@/lib/resolveUrl";
import type {
  BuiltRequest,
  ChatAdapter,
  ParsedCompletion,
  StreamDelta,
} from "./types";
import { openaiStyleUsage } from "./types";

function toInput(messages: ApiMessage[], systemPrompt: string) {
  const input: Array<{ role: string; content: unknown }> = [];
  for (const m of messages) {
    if (m.role === "system") continue;
    input.push({
      role: m.role,
      content: toOpenAICompatibleContent(m.content, m.attachments),
    });
  }
  return { input, instructions: systemPrompt.trim() || undefined };
}

export const openaiResponsesAdapter: ChatAdapter = {
  id: "openai_responses",
  label: "OpenAI Responses",
  streamFormat: "sse",

  buildRequest(config, messages, extraHeaders): BuiltRequest {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...extraHeaders,
    };
    if (config.apiKey) {
      headers.Authorization = `Bearer ${config.apiKey}`;
    }

    const system =
      messages.find((m) => m.role === "system")?.content ?? config.systemPrompt;
    const { input, instructions } = toInput(messages, system);

    const body: Record<string, unknown> = {
      model: config.model,
      input,
      temperature: config.temperature,
      max_output_tokens: config.maxTokens,
      top_p: config.topP,
      stream: config.stream,
    };
    if (instructions) body.instructions = instructions;

    return {
      url: resolveOpenAIResponsesUrl(config.apiUrl),
      method: "POST",
      headers,
      body,
    };
  },

  parseResponse(data): ParsedCompletion {
    const obj = data as {
      output_text?: string;
      output?: Array<{
        content?: Array<{ type?: string; text?: string }>;
      }>;
    };
    let content = obj.output_text ?? "";
    if (!content && obj.output) {
      content = obj.output
        .flatMap((o) => o.content ?? [])
        .filter((c) => c.type === "output_text" || Boolean(c.text))
        .map((c) => c.text ?? "")
        .join("");
    }
    return { content, usage: openaiStyleUsage(data), raw: data };
  },

  parseStreamChunk(data): StreamDelta {
    const obj = data as {
      type?: string;
      delta?: string | { text?: string };
    };
    if (obj.type === "response.output_text.delta") {
      if (typeof obj.delta === "string") return { text: obj.delta };
      return { text: obj.delta?.text ?? "" };
    }
    return {};
  },

  extractUsage: openaiStyleUsage,
};
