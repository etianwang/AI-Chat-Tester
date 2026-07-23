import type { ApiConfig, ApiMessage, ApiType, TokenUsage } from "@/types";

export type StreamFormat = "sse" | "ndjson";

export interface BuiltRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: Record<string, unknown> | null;
}

export interface ParsedCompletion {
  content: string;
  thinking?: string;
  usage: TokenUsage | null;
  raw: unknown;
}

export interface StreamDelta {
  text?: string;
  thinking?: string;
}

export interface ChatAdapter {
  id: ApiType;
  label: string;
  streamFormat: StreamFormat;
  buildRequest: (
    config: ApiConfig,
    messages: ApiMessage[],
    extraHeaders: Record<string, string>,
  ) => BuiltRequest;
  parseResponse: (data: unknown) => ParsedCompletion;
  parseStreamChunk: (data: unknown) => StreamDelta;
  extractUsage: (data: unknown) => TokenUsage | null;
}

export function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function openaiStyleUsage(data: unknown): TokenUsage | null {
  if (!data || typeof data !== "object") return null;
  const usage = (data as { usage?: Record<string, number> }).usage;
  if (!usage) return null;
  return {
    promptTokens: usage.prompt_tokens ?? usage.input_tokens ?? 0,
    completionTokens: usage.completion_tokens ?? usage.output_tokens ?? 0,
    totalTokens:
      usage.total_tokens ??
      (usage.prompt_tokens ?? usage.input_tokens ?? 0) +
        (usage.completion_tokens ?? usage.output_tokens ?? 0),
  };
}
