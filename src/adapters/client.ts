import { getAdapter } from "@/adapters/index";
import { createId } from "@/adapters/types";
import type { ChatAdapter } from "@/adapters/types";
import { mapHttpError, mapNetworkError } from "@/lib/errors";
import {
  buildApiMessages,
  parseCustomHeaders,
  redactForLog,
  redactHeaders,
  redactUrl,
} from "@/lib/request";
import { isolateVisionHistory } from "@/lib/multimodal";
import type {
  ApiConfig,
  ApiMessage,
  RequestLogEntry,
  TokenUsage,
} from "@/types";

export interface SendChatParams {
  config: ApiConfig;
  history: ApiMessage[];
  signal: AbortSignal;
  onDelta?: (chunk: { text?: string; thinking?: string }) => void;
  onLog?: (entry: RequestLogEntry) => void;
}

export interface SendChatResult {
  content: string;
  thinking?: string;
  usage: TokenUsage | null;
  log: RequestLogEntry;
}

type StreamState = {
  content: string;
  thinking: string;
  usage: TokenUsage | null;
  rawChunks: unknown[];
};

function processJsonChunk(
  adapter: ChatAdapter,
  json: unknown,
  onDelta: SendChatParams["onDelta"],
  state: StreamState,
) {
  state.rawChunks.push(json);
  const piece = adapter.parseStreamChunk(json);
  const text = typeof piece.text === "string" ? piece.text : "";
  const thinking = typeof piece.thinking === "string" ? piece.thinking : "";
  if (text) {
    state.content += text;
    onDelta?.({ text });
  }
  if (thinking) {
    state.thinking += thinking;
    onDelta?.({ thinking });
  }
  const u = adapter.extractUsage(json);
  if (u) state.usage = u;
}

async function readSseStream(
  response: Response,
  adapter: ChatAdapter,
  onDelta?: SendChatParams["onDelta"],
): Promise<StreamState> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("响应无正文流");

  const decoder = new TextDecoder();
  let buffer = "";
  const state: StreamState = {
    content: "",
    thinking: "",
    usage: null,
    rawChunks: [],
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      try {
        processJsonChunk(adapter, JSON.parse(data) as unknown, onDelta, state);
      } catch {
        // ignore malformed chunk
      }
    }
  }

  return state;
}

async function readNdjsonStream(
  response: Response,
  adapter: ChatAdapter,
  onDelta?: SendChatParams["onDelta"],
): Promise<StreamState> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("响应无正文流");

  const decoder = new TextDecoder();
  let buffer = "";
  const state: StreamState = {
    content: "",
    thinking: "",
    usage: null,
    rawChunks: [],
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        processJsonChunk(adapter, JSON.parse(trimmed) as unknown, onDelta, state);
      } catch {
        // ignore
      }
    }
  }

  if (buffer.trim()) {
    try {
      processJsonChunk(
        adapter,
        JSON.parse(buffer.trim()) as unknown,
        onDelta,
        state,
      );
    } catch {
      // ignore
    }
  }

  return state;
}

function looksLikeJsonResponse(response: Response): boolean {
  const ct = (response.headers.get("content-type") ?? "").toLowerCase();
  if (ct.includes("text/event-stream")) return false;
  if (ct.includes("application/x-ndjson")) return false;
  return ct.includes("application/json");
}

export async function sendChat(params: SendChatParams): Promise<SendChatResult> {
  const { config, history, signal, onDelta, onLog } = params;
  const adapter = getAdapter(config.apiType);
  const preparedHistory =
    config.visionIsolateTurn !== false
      ? isolateVisionHistory(history)
      : history;
  const messages = buildApiMessages(config.systemPrompt, preparedHistory);
  const extraHeaders = parseCustomHeaders(config.customHeaders);
  const built = adapter.buildRequest(config, messages, extraHeaders);

  const log: RequestLogEntry = {
    id: createId(),
    method: built.method,
    url: redactUrl(built.url),
    headers: redactHeaders(built.headers),
    body: redactForLog(built.body),
    status: null,
    latencyMs: null,
    response: null,
    usage: null,
    error: null,
    createdAt: Date.now(),
  };

  const started = performance.now();

  try {
    const response = await fetch(built.url, {
      method: built.method,
      headers: built.headers,
      body: built.body == null ? undefined : JSON.stringify(built.body),
      signal,
    });

    log.status = response.status;
    log.latencyMs = Math.round(performance.now() - started);

    if (!response.ok) {
      let errorBody: unknown = null;
      try {
        errorBody = await response.json();
      } catch {
        errorBody = await response.text().catch(() => null);
      }
      log.response = errorBody;
      log.error = mapHttpError(response.status);
      onLog?.(log);
      throw Object.assign(new Error(log.error), { log });
    }

    const useStream = config.stream && !looksLikeJsonResponse(response);

    if (useStream) {
      const streamed =
        adapter.streamFormat === "ndjson"
          ? await readNdjsonStream(response, adapter, onDelta)
          : await readSseStream(response, adapter, onDelta);
      log.response = {
        streamed: true,
        format: adapter.streamFormat,
        chunks: streamed.rawChunks.length,
      };
      log.usage = streamed.usage;
      log.latencyMs = Math.round(performance.now() - started);
      onLog?.(log);
      return {
        content: streamed.content,
        thinking: streamed.thinking || undefined,
        usage: streamed.usage,
        log,
      };
    }

    const data: unknown = await response.json();
    const parsed = adapter.parseResponse(data);
    log.response = data;
    log.usage = parsed.usage;
    log.latencyMs = Math.round(performance.now() - started);
    onLog?.(log);
    return {
      content: parsed.content,
      thinking: parsed.thinking,
      usage: parsed.usage,
      log,
    };
  } catch (error) {
    if (log.status == null) {
      log.latencyMs = Math.round(performance.now() - started);
      log.error = mapNetworkError(error);
      onLog?.(log);
    }
    throw error;
  }
}

export async function testConnection(
  config: ApiConfig,
  onLog?: (entry: RequestLogEntry) => void,
): Promise<SendChatResult> {
  const controller = new AbortController();
  // thinking 模型会先消耗 thinking tokens，探测时给足额度
  const probeMax =
    config.apiType === "anthropic_messages"
      ? Math.max(config.maxTokens, 256)
      : Math.min(Math.max(config.maxTokens, 16), 64);
  const probeConfig: ApiConfig = {
    ...config,
    stream: false,
    maxTokens: probeMax,
  };
  return sendChat({
    config: probeConfig,
    history: [{ role: "user", content: "ping" }],
    signal: controller.signal,
    onLog,
  });
}
