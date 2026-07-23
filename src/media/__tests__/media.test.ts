import { describe, expect, it, vi } from "vitest";
import {
  normalizeMediaBase,
  openaiImagesUrl,
  openaiSpeechUrl,
  siliconflowVideoStatusUrl,
  siliconflowVideoSubmitUrl,
  siliconflowVoiceUploadUrl,
  zhipuAsyncResultUrl,
  zhipuImagesUrl,
} from "@/media/resolveUrl";
import { pollUntil } from "@/media/poll";
import { applyMediaPreset } from "@/media/presets";
import {
  extractImageUrls,
  extractVideoUrls,
  resolveSiliconflowVoice,
} from "@/media/client";
import type { MediaConfig } from "@/media/types";
import { DEFAULT_MEDIA_CONFIG } from "@/media/types";

function fullConfig(partial: Partial<MediaConfig>): MediaConfig {
  return { ...DEFAULT_MEDIA_CONFIG, ...partial };
}

describe("TR-30 media URL resolve", () => {
  it("OpenAI images/speech paths", () => {
    expect(openaiImagesUrl("https://api.openai.com")).toBe(
      "https://api.openai.com/v1/images/generations",
    );
    expect(openaiSpeechUrl("https://api.openai.com/v1")).toBe(
      "https://api.openai.com/v1/audio/speech",
    );
  });

  it("从 chat completions URL 归一化 base", () => {
    expect(
      normalizeMediaBase(
        "https://open.bigmodel.cn/api/paas/v4/chat/completions",
      ),
    ).toBe("https://open.bigmodel.cn/api");
  });

  it("智谱同步/异步文生图路径", () => {
    const base = "https://open.bigmodel.cn/api";
    expect(zhipuImagesUrl(base, false)).toBe(
      "https://open.bigmodel.cn/api/paas/v4/images/generations",
    );
    expect(zhipuImagesUrl(base, true)).toBe(
      "https://open.bigmodel.cn/api/paas/v4/async/images/generations",
    );
    expect(zhipuAsyncResultUrl(base, "task-1")).toContain(
      "/paas/v4/async-result/task-1",
    );
  });
});

describe("TR-31 pollUntil", () => {
  it("PROCESSING 后 SUCCESS", async () => {
    let n = 0;
    const value = await pollUntil(
      async () => {
        n += 1;
        if (n < 3) {
          return { done: false, status: "PROCESSING", raw: { n } };
        }
        return { done: true, status: "SUCCESS", value: { ok: true }, raw: { n } };
      },
      { intervalMs: 1, timeoutMs: 1000 },
    );
    expect(value).toEqual({ ok: true });
    expect(n).toBe(3);
  });
});

describe("media presets", () => {
  it("智谱预设 dialect=zhipu", () => {
    const patch = applyMediaPreset("zhipu");
    expect(patch?.dialect).toBe("zhipu");
    expect(patch?.baseUrl).toContain("bigmodel.cn");
  });

  it("硅基预设 dialect=siliconflow", () => {
    const patch = applyMediaPreset("siliconflow");
    expect(patch?.dialect).toBe("siliconflow");
    expect(patch?.baseUrl).toContain("siliconflow.cn");
    expect(patch?.ttsVoice).toContain(":");
  });
});

describe("generateImage openai mock", () => {
  it("解析 data[].url", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({
          data: [{ url: "https://cdn.example/a.png" }],
        }),
      }),
    );
    const { generateImage } = await import("@/media/client");
    const result = await generateImage(
      fullConfig({
        dialect: "openai",
        baseUrl: "https://api.openai.com",
        apiKey: "sk",
      }),
      { prompt: "cat" },
    );
    expect(result.urls).toEqual(["https://cdn.example/a.png"]);
    vi.unstubAllGlobals();
  });
});

describe("TR-35 siliconflow image", () => {
  it("URL + image_size body + images[].url", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => "application/json" },
      json: async () => ({
        images: [{ url: "https://sf.example/out.png" }],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const { generateImage } = await import("@/media/client");
    const result = await generateImage(
      fullConfig({
        dialect: "siliconflow",
        baseUrl: "https://api.siliconflow.cn",
        apiKey: "sk",
        imageModel: "black-forest-labs/FLUX.1-schnell",
        imageSize: "1024x1024",
        negativePrompt: "blur",
        imageSteps: 20,
        guidanceScale: 7.5,
        batchSize: 2,
      }),
      { prompt: "cat" },
    );
    expect(result.urls).toEqual(["https://sf.example/out.png"]);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.siliconflow.cn/v1/images/generations");
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(body.image_size).toBe("1024x1024");
    expect(body.size).toBeUndefined();
    expect(body.negative_prompt).toBe("blur");
    expect(body.batch_size).toBe(2);
    expect(body.num_inference_steps).toBe(20);
    vi.unstubAllGlobals();
  });

  it("extractImageUrls 兼容 images 与 data", () => {
    expect(
      extractImageUrls({ images: [{ url: "https://a" }], data: [{ url: "https://b" }] }),
    ).toEqual(["https://b", "https://a"]);
  });
});

describe("TR-36 siliconflow TTS voice", () => {
  it("resolveSiliconflowVoice 补全 Model:name", () => {
    expect(
      resolveSiliconflowVoice("FunAudioLLM/CosyVoice2-0.5B", "alex"),
    ).toBe("FunAudioLLM/CosyVoice2-0.5B:alex");
    expect(
      resolveSiliconflowVoice(
        "FunAudioLLM/CosyVoice2-0.5B",
        "FunAudioLLM/CosyVoice2-0.5B:bella",
      ),
    ).toBe("FunAudioLLM/CosyVoice2-0.5B:bella");
  });

  it("speech body 含 Model:voice 与 gain", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => "audio/mpeg" },
      arrayBuffer: async () => new ArrayBuffer(8),
    });
    vi.stubGlobal("fetch", fetchMock);
    const { synthesizeSpeech } = await import("@/media/client");
    await synthesizeSpeech(
      fullConfig({
        dialect: "siliconflow",
        baseUrl: "https://api.siliconflow.cn",
        apiKey: "sk",
        ttsModel: "FunAudioLLM/CosyVoice2-0.5B",
        ttsVoice: "alex",
        ttsGain: 2,
      }),
      { input: "你好" },
    );
    const body = JSON.parse(String(fetchMock.mock.calls[0][1].body)) as Record<
      string,
      unknown
    >;
    expect(body.voice).toBe("FunAudioLLM/CosyVoice2-0.5B:alex");
    expect(body.gain).toBe(2);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://api.siliconflow.cn/v1/audio/speech",
    );
    vi.unstubAllGlobals();
  });
});

describe("TR-37 siliconflow video", () => {
  it("video submit/status URLs", () => {
    const base = "https://api.siliconflow.cn";
    expect(siliconflowVideoSubmitUrl(base)).toBe(
      "https://api.siliconflow.cn/v1/video/submit",
    );
    expect(siliconflowVideoStatusUrl(base)).toBe(
      "https://api.siliconflow.cn/v1/video/status",
    );
    expect(siliconflowVoiceUploadUrl(base)).toContain("/v1/uploads/audio/voice");
  });

  it("submit + poll Succeed → videos[].url", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({ requestId: "req-1" }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({ status: "InProgress" }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({
          status: "Succeed",
          results: { videos: [{ url: "https://sf.example/v.mp4" }] },
        }),
      });
    vi.stubGlobal("fetch", fetchMock);
    const { generateVideo } = await import("@/media/client");
    const result = await generateVideo(
      fullConfig({
        dialect: "siliconflow",
        baseUrl: "https://api.siliconflow.cn",
        apiKey: "sk",
        videoModel: "Wan-AI/Wan2.2-T2V-A14B",
        videoSize: "1280x720",
      }),
      { prompt: "waves" },
      { pollIntervalMs: 1, pollTimeoutMs: 5000 },
    );
    expect(result.requestId).toBe("req-1");
    expect(result.urls).toEqual(["https://sf.example/v.mp4"]);
    expect(fetchMock.mock.calls[0][0]).toContain("/v1/video/submit");
    expect(fetchMock.mock.calls[1][0]).toContain("/v1/video/status");
    const submitBody = JSON.parse(String(fetchMock.mock.calls[0][1].body));
    expect(submitBody.image_size).toBe("1280x720");
    vi.unstubAllGlobals();
  });

  it("extractVideoUrls", () => {
    expect(
      extractVideoUrls({
        results: { videos: [{ url: "https://v.mp4" }] },
      }),
    ).toEqual(["https://v.mp4"]);
  });
});
