import { describe, expect, it, beforeEach, vi } from "vitest";
import { DEFAULT_CONFIG } from "@/types";
import {
  clearStoredConfig,
  loadConfig,
  saveConfig,
} from "@/lib/storage";
import { mapHttpError, mapNetworkError } from "@/lib/errors";
import {
  applyBodyTemplate,
  buildApiMessages,
  parseCustomHeaders,
  redactHeaders,
} from "@/lib/request";
import { toOpenAICompatibleContent } from "@/lib/multimodal";
import { openaiChatAdapter } from "@/adapters/openaiChat";
import { anthropicAdapter } from "@/adapters/anthropicMessages";
import { geminiAdapter } from "@/adapters/gemini";
import { openaiResponsesAdapter } from "@/adapters/openaiResponses";
import { applyPreset } from "@/adapters/presets";
import { buildApiMessages as buildMsgs } from "@/lib/request";
import {
  resolveAnthropicUrl,
  resolveAzureOpenAIUrl,
  resolveGeminiBaseUrl,
  resolveOllamaUrl,
  resolveOpenAIChatUrl,
  resolveOpenAIResponsesUrl,
} from "@/lib/resolveUrl";

describe("TR-01 配置默认值", () => {
  beforeEach(() => {
    clearStoredConfig();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("首次加载为默认值", () => {
    const config = loadConfig();
    expect(config.apiUrl).toBe(DEFAULT_CONFIG.apiUrl);
    expect(config.model).toBe("gpt-4.1");
    expect(config.temperature).toBe(0.7);
    expect(config.maxTokens).toBe(2048);
    expect(config.topP).toBe(1);
    expect(config.stream).toBe(true);
    expect(config.systemPrompt).toBe("You are a helpful assistant.");
    expect(config.apiType).toBe("openai_chat");
  });
});

describe("TR-02 / TR-03 配置持久化与记住 SK", () => {
  beforeEach(() => {
    clearStoredConfig();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("保存后刷新恢复非 SK 字段，默认不记住 SK", () => {
    saveConfig({
      ...DEFAULT_CONFIG,
      model: "demo-model",
      apiKey: "sk-secret-key",
      rememberKey: false,
    });
    const loaded = loadConfig();
    expect(loaded.model).toBe("demo-model");
    expect(localStorage.getItem("ai-chat-tester:apiKey")).toBeNull();
    expect(sessionStorage.getItem("ai-chat-tester:apiKey")).toBe("sk-secret-key");
    expect(loaded.apiKey).toBe("sk-secret-key");
  });

  it("记住 SK 写入 localStorage", () => {
    saveConfig({
      ...DEFAULT_CONFIG,
      apiKey: "sk-remembered",
      rememberKey: true,
    });
    expect(localStorage.getItem("ai-chat-tester:apiKey")).toBe("sk-remembered");
    expect(sessionStorage.getItem("ai-chat-tester:apiKey")).toBeNull();
    expect(loadConfig().apiKey).toBe("sk-remembered");
  });

  it("兼容旧 chat_completions 类型", () => {
    localStorage.setItem(
      "ai-chat-tester:config",
      JSON.stringify({ apiType: "chat_completions", model: "x" }),
    );
    expect(loadConfig().apiType).toBe("openai_chat");
  });
});

describe("TR-04 消息组装", () => {
  it("含 system 与 history", () => {
    const messages = buildApiMessages("sys", [
      { role: "user", content: "hi" },
      { role: "assistant", content: "hello" },
    ]);
    expect(messages).toEqual([
      { role: "system", content: "sys" },
      { role: "user", content: "hi" },
      { role: "assistant", content: "hello" },
    ]);
  });
});

describe("TR-05 错误映射", () => {
  it("映射 HTTP 状态", () => {
    expect(mapHttpError(401)).toBe("API Key 错误");
    expect(mapHttpError(404)).toBe("URL 错误");
    expect(mapHttpError(429)).toBe("请求过快");
    expect(mapHttpError(500)).toBe("服务器异常");
  });

  it("映射网络错误", () => {
    expect(mapNetworkError(new TypeError("Failed to fetch"))).toContain(
      "连接失败",
    );
    expect(
      mapNetworkError(new DOMException("Aborted", "AbortError")),
    ).toBe("已停止生成");
  });
});

describe("TR-08 Stream 解析", () => {
  it("增量拼接 delta", () => {
    const a = openaiChatAdapter.parseStreamChunk({
      choices: [{ delta: { content: "你" } }],
    });
    const b = openaiChatAdapter.parseStreamChunk({
      choices: [{ delta: { content: "好" } }],
    });
    expect((a.text ?? "") + (b.text ?? "")).toBe("你好");
  });
});

describe("TR-11 / TR-12 Headers 与 Body 模板", () => {
  it("脱敏 Authorization", () => {
    const redacted = redactHeaders({
      Authorization: "Bearer sk-abcdefghijklmnop",
      "Content-Type": "application/json",
    });
    expect(redacted.Authorization).toContain("…");
    expect(redacted.Authorization).not.toContain("sk-abcdefghijklmnop");
    expect(redacted["Content-Type"]).toBe("application/json");
  });

  it("解析自定义 headers", () => {
    expect(parseCustomHeaders("x-api-key: abc\nFoo: bar")).toEqual({
      "x-api-key": "abc",
      Foo: "bar",
    });
  });

  it("Body 模板注入 messages 并同步字段", () => {
    const body = applyBodyTemplate(
      DEFAULT_CONFIG.bodyTemplate,
      { ...DEFAULT_CONFIG, model: "m1", useBodyTemplate: true },
      [{ role: "user", content: "ping" }],
    );
    expect(body.messages).toEqual([{ role: "user", content: "ping" }]);
    expect(body.model).toBe("m1");
    expect(body.stream).toBe(true);
  });
});

describe("URL 自动补全", () => {
  it("OpenAI Chat", () => {
    expect(resolveOpenAIChatUrl("https://api.deepseek.com")).toBe(
      "https://api.deepseek.com/v1/chat/completions",
    );
    expect(resolveOpenAIChatUrl("https://api.deepseek.com/v1")).toBe(
      "https://api.deepseek.com/v1/chat/completions",
    );
    expect(
      resolveOpenAIChatUrl(
        "https://dashscope.aliyuncs.com/compatible-mode/v1",
      ),
    ).toBe(
      "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
    );
    expect(
      resolveOpenAIChatUrl(
        "https://api.openai.com/v1/chat/completions",
      ),
    ).toBe("https://api.openai.com/v1/chat/completions");
  });

  it("OpenAI Responses", () => {
    expect(resolveOpenAIResponsesUrl("https://api.openai.com")).toBe(
      "https://api.openai.com/v1/responses",
    );
    expect(resolveOpenAIResponsesUrl("https://api.openai.com/v1")).toBe(
      "https://api.openai.com/v1/responses",
    );
  });

  it("Anthropic", () => {
    expect(resolveAnthropicUrl("https://claude.ai4cn.cloud")).toBe(
      "https://claude.ai4cn.cloud/v1/messages",
    );
    expect(resolveAnthropicUrl("https://x.com/v1")).toBe(
      "https://x.com/v1/messages",
    );
  });

  it("Ollama", () => {
    expect(resolveOllamaUrl("http://127.0.0.1:11434")).toBe(
      "http://127.0.0.1:11434/api/chat",
    );
    expect(resolveOllamaUrl("http://127.0.0.1:11434/api")).toBe(
      "http://127.0.0.1:11434/api/chat",
    );
  });

  it("Gemini base", () => {
    expect(
      resolveGeminiBaseUrl("https://generativelanguage.googleapis.com"),
    ).toBe("https://generativelanguage.googleapis.com/v1beta");
    expect(
      resolveGeminiBaseUrl(
        "https://generativelanguage.googleapis.com/v1beta",
      ),
    ).toBe("https://generativelanguage.googleapis.com/v1beta");
  });

  it("Azure deployments 补 chat/completions", () => {
    expect(
      resolveAzureOpenAIUrl(
        "https://my.openai.azure.com/openai/deployments/gpt-4o",
      ),
    ).toBe(
      "https://my.openai.azure.com/openai/deployments/gpt-4o/chat/completions",
    );
  });
});

describe("TR-15 服务商预设", () => {
  it("DeepSeek 预设填充", () => {
    const patch = applyPreset("deepseek");
    expect(patch?.apiType).toBe("openai_chat");
    expect(patch?.apiUrl).toContain("api.deepseek.com");
    expect(patch?.model).toContain("deepseek");
  });

  it("自定义 Anthropic 预设", () => {
    const patch = applyPreset("anthropic_compatible");
    expect(patch?.apiType).toBe("anthropic_messages");
    expect(patch?.apiUrl).toBe("https://example.com");
  });
});

describe("TR-16 Anthropic 请求形态", () => {
  it("system 独立且 headers 正确", () => {
    const messages = buildMsgs("你是助手", [
      { role: "user", content: "hi" },
      { role: "assistant", content: "hello" },
      { role: "user", content: "again" },
    ]);
    const req = anthropicAdapter.buildRequest(
      {
        ...DEFAULT_CONFIG,
        apiType: "anthropic_messages",
        apiUrl: "https://api.anthropic.com/v1/messages",
        apiKey: "sk-ant",
        model: "claude-sonnet-4-20250514",
      },
      messages,
      {},
    );
    expect(req.headers["x-api-key"]).toBe("sk-ant");
    expect(req.headers["anthropic-version"]).toBeTruthy();
    expect(req.body?.system).toBe("你是助手");
    expect(req.body?.messages).toEqual([
      { role: "user", content: "hi" },
      { role: "assistant", content: "hello" },
      { role: "user", content: "again" },
    ]);
  });

  it("base URL 自动补全 /v1/messages", () => {
    const req = anthropicAdapter.buildRequest(
      {
        ...DEFAULT_CONFIG,
        apiType: "anthropic_messages",
        apiUrl: "https://claude.ai4cn.cloud",
        apiKey: "sk-ant",
      },
      [{ role: "user", content: "hi" }],
      {},
    );
    expect(req.url).toBe("https://claude.ai4cn.cloud/v1/messages");
  });

  it("解析 thinking + text content blocks", () => {
    const parsed = anthropicAdapter.parseResponse({
      content: [
        { type: "thinking", thinking: "先想一下" },
        { type: "text", text: "Pong! 我在这里" },
      ],
      usage: { input_tokens: 10, output_tokens: 5 },
    });
    expect(parsed.thinking).toBe("先想一下");
    expect(parsed.content).toBe("Pong! 我在这里");
    expect(parsed.usage?.totalTokens).toBe(15);
  });

  it("流式 delta 不会拼出 [object Object]", () => {
    const a = anthropicAdapter.parseStreamChunk({
      type: "content_block_delta",
      delta: { type: "text_delta", text: "你" },
    });
    const b = anthropicAdapter.parseStreamChunk({
      type: "content_block_delta",
      delta: { type: "text_delta", text: { text: "好" } },
    });
    const c = anthropicAdapter.parseStreamChunk({
      choices: [{ delta: { content: [{ type: "text", text: "！" }] } }],
    });
    expect(`${a.text ?? ""}${b.text ?? ""}${c.text ?? ""}`).toBe("你好！");
    expect(`${a.text ?? ""}${b.text ?? ""}${c.text ?? ""}`).not.toContain(
      "[object Object]",
    );
  });
});

describe("TR-17 Gemini 请求形态", () => {
  it("拼路径且 assistant→model", () => {
    const messages = buildMsgs("sys", [
      { role: "user", content: "u" },
      { role: "assistant", content: "a" },
    ]);
    const req = geminiAdapter.buildRequest(
      {
        ...DEFAULT_CONFIG,
        apiType: "gemini",
        apiUrl: "https://generativelanguage.googleapis.com/v1beta",
        apiKey: "gkey",
        model: "gemini-2.0-flash",
        stream: false,
      },
      messages,
      {},
    );
    expect(req.url).toContain("models/gemini-2.0-flash:generateContent");
    expect(req.url).toContain("key=gkey");
    expect(req.body?.systemInstruction).toBeTruthy();
    expect(req.body?.contents).toEqual([
      { role: "user", parts: [{ text: "u" }] },
      { role: "model", parts: [{ text: "a" }] },
    ]);
  });
});

describe("TR-18 Responses API", () => {
  it("使用 input / instructions / max_output_tokens", () => {
    const messages = buildMsgs("be nice", [{ role: "user", content: "hi" }]);
    const req = openaiResponsesAdapter.buildRequest(
      {
        ...DEFAULT_CONFIG,
        apiType: "openai_responses",
        apiUrl: "https://api.openai.com/v1/responses",
        apiKey: "sk",
      },
      messages,
      {},
    );
    expect(req.body?.input).toEqual([{ role: "user", content: "hi" }]);
    expect(req.body?.instructions).toBe("be nice");
    expect(req.body?.max_output_tokens).toBe(2048);
  });
});

describe("TR-24 多模态附件组装", () => {
  it("OpenAI content 含 text + image_url", () => {
    const parts = toOpenAICompatibleContent("看图", [
      {
        id: "1",
        name: "a.png",
        mimeType: "image/png",
        size: 10,
        kind: "image",
        dataUrl: "data:image/png;base64,abc",
      },
    ]);
    expect(Array.isArray(parts)).toBe(true);
    const arr = parts as Array<Record<string, unknown>>;
    expect(arr[0]).toEqual({ type: "text", text: "看图" });
    expect(arr[1]).toMatchObject({
      type: "image_url",
      image_url: { url: "data:image/png;base64,abc", detail: "high" },
    });
  });
});

describe("TR-28 图片 MIME 规范化", () => {
  it("Anthropic：jpg 无 type 时 media_type 为 image/jpeg，且图片在文本前", async () => {
    const { toAnthropicContent, normalizeMimeType, ensureDataUrlMime } =
      await import("@/lib/multimodal");

    const mime = normalizeMimeType("application/octet-stream", "berry.jpg");
    expect(mime).toBe("image/jpeg");

    const dataUrl = ensureDataUrlMime(
      "data:application/octet-stream;base64,/9j/abc",
      mime,
    );
    expect(dataUrl.startsWith("data:image/jpeg;base64,")).toBe(true);

    const parts = toAnthropicContent("这是什么", [
      {
        id: "1",
        name: "berry.jpg",
        mimeType: "application/octet-stream",
        size: 10,
        kind: "image",
        dataUrl,
      },
    ]);
    expect(Array.isArray(parts)).toBe(true);
    const arr = parts as Array<Record<string, unknown>>;
    expect(arr[0]).toMatchObject({
      type: "image",
      source: { type: "base64", media_type: "image/jpeg" },
    });
    expect(arr[1]).toEqual({ type: "text", text: "这是什么" });
  });

  it("parseDataUrl 支持 charset 参数", async () => {
    const { parseDataUrl } = await import("@/lib/multimodal");
    const parsed = parseDataUrl("data:image/png;charset=utf-8;base64,QUJD");
    expect(parsed).toEqual({ mediaType: "image/png", data: "QUJD" });
  });

  it("含图时 isolateVisionHistory 只保留末条 user", async () => {
    const { isolateVisionHistory } = await import("@/lib/multimodal");
    const history = [
      { role: "user" as const, content: "上一轮文字" },
      { role: "assistant" as const, content: "回复很长…" },
      {
        role: "user" as const,
        content: "这是什么",
        attachments: [
          {
            id: "1",
            name: "a.png",
            mimeType: "image/png",
            size: 10,
            kind: "image" as const,
            dataUrl: "data:image/png;base64,abc",
          },
        ],
      },
    ];
    const isolated = isolateVisionHistory(history);
    expect(isolated).toHaveLength(1);
    expect(isolated[0]?.content).toBe("这是什么");
    expect(isolated[0]?.attachments).toHaveLength(1);
  });
});

describe("Adapter buildRequest", () => {
  it("构建 Chat Completions 请求", () => {
    const req = openaiChatAdapter.buildRequest(
      { ...DEFAULT_CONFIG, apiKey: "sk-test" },
      [{ role: "user", content: "hi" }],
      { "x-custom": "1" },
    );
    expect(req.method).toBe("POST");
    expect(req.url).toBe(DEFAULT_CONFIG.apiUrl);
    expect(req.headers.Authorization).toBe("Bearer sk-test");
    expect(req.headers["x-custom"]).toBe("1");
    expect(req.body?.messages).toEqual([{ role: "user", content: "hi" }]);
  });
});

describe("sendChat 集成（mock fetch）", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("非流式成功并写入日志", async () => {
    const { sendChat } = await import("@/adapters/client");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ message: { content: "pong" } }],
          usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
        }),
      }),
    );

    const logs: unknown[] = [];
    const result = await sendChat({
      config: { ...DEFAULT_CONFIG, stream: false, apiKey: "sk" },
      history: [{ role: "user", content: "ping" }],
      signal: new AbortController().signal,
      onLog: (e) => logs.push(e),
    });

    expect(result.content).toBe("pong");
    expect(result.usage?.totalTokens).toBe(2);
    expect(logs).toHaveLength(1);
    expect((logs[0] as { status: number }).status).toBe(200);
  });
});
