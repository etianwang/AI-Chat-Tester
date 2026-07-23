import { createId } from "@/adapters/types";
import { parseCustomHeaders, redactForLog, redactHeaders, redactUrl } from "@/lib/request";
import { pollUntil } from "@/media/poll";
import {
  openaiImagesUrl,
  openaiSpeechUrl,
  siliconflowVideoStatusUrl,
  siliconflowVideoSubmitUrl,
  siliconflowVoiceUploadUrl,
  zhipuAsyncChatUrl,
  zhipuAsyncResultUrl,
  zhipuFilesUrl,
  zhipuImagesUrl,
  zhipuSpeechUrl,
  zhipuVoiceCloneUrl,
} from "@/media/resolveUrl";
import type {
  AsyncChatParams,
  AsyncChatResult,
  ImageGenParams,
  ImageGenResult,
  MediaConfig,
  MediaLogFn,
  SpeechParams,
  SpeechResult,
  VideoGenParams,
  VideoGenResult,
  VoiceCloneParams,
  VoiceCloneResult,
} from "@/media/types";
import type { RequestLogEntry } from "@/types";

function authHeaders(config: MediaConfig): Record<string, string> {
  const extra = parseCustomHeaders(config.customHeaders);
  const headers: Record<string, string> = { ...extra };
  if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
  return headers;
}

function startLog(
  method: string,
  url: string,
  headers: Record<string, string>,
  body: unknown,
): RequestLogEntry {
  return {
    id: createId(),
    method,
    url: redactUrl(url),
    headers: redactHeaders(headers),
    body: redactForLog(body),
    status: null,
    latencyMs: null,
    response: null,
    usage: null,
    error: null,
    createdAt: Date.now(),
  };
}

async function finishJson(
  log: RequestLogEntry,
  response: Response,
  started: number,
  onLog?: MediaLogFn,
): Promise<unknown> {
  log.status = response.status;
  log.latencyMs = Math.round(performance.now() - started);
  let data: unknown = null;
  const ct = response.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) {
    data = await response.json().catch(() => null);
  } else {
    data = await response.text().catch(() => null);
  }
  log.response = redactForLog(data);
  if (!response.ok) {
    log.error = `HTTP ${response.status}`;
    onLog?.(log);
    throw new Error(extractErrorMessage(data) || `请求失败 HTTP ${response.status}`);
  }
  onLog?.(log);
  return data;
}

function extractErrorMessage(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const err = (data as { error?: { message?: string } | string }).error;
  if (typeof err === "string") return err;
  if (err && typeof err === "object" && typeof err.message === "string") return err.message;
  const msg = (data as { message?: string }).message;
  if (typeof msg === "string") return msg;
  return "";
}

/** 硅基系统音色需 Model:voice；裸 voice 名则拼上 ttsModel */
export function resolveSiliconflowVoice(model: string, voice: string): string {
  const v = voice.trim();
  if (!v) return `${model}:alex`;
  if (v.includes(":")) return v;
  if (v.startsWith("speech:") || v.includes("/")) return v;
  return `${model}:${v}`;
}

export async function generateImage(
  config: MediaConfig,
  params: ImageGenParams,
  opts?: { signal?: AbortSignal; onLog?: MediaLogFn },
): Promise<ImageGenResult> {
  const asyncMode = Boolean(params.async ?? config.imageAsync);
  if (asyncMode && config.dialect !== "zhipu") {
    throw new Error("当前方言不支持异步文生图，请改用「智谱」方言或关闭异步");
  }

  const model = params.model || config.imageModel;
  const size = params.size || config.imageSize;
  const quality = params.quality || config.imageQuality;
  const url =
    config.dialect === "zhipu"
      ? zhipuImagesUrl(config.baseUrl, asyncMode)
      : openaiImagesUrl(config.baseUrl);

  const body: Record<string, unknown> = {
    model,
    prompt: params.prompt,
  };

  if (config.dialect === "siliconflow") {
    body.image_size = size;
    const neg = params.negativePrompt ?? config.negativePrompt;
    if (neg) body.negative_prompt = neg;
    const steps = params.numInferenceSteps ?? config.imageSteps;
    if (steps > 0) body.num_inference_steps = steps;
    const guidance = params.guidanceScale ?? config.guidanceScale;
    if (guidance > 0) body.guidance_scale = guidance;
    const batch = params.batchSize ?? config.batchSize;
    if (batch > 1) body.batch_size = batch;
    const ref = params.image || config.refImage;
    if (ref) body.image = ref;
    if (params.seed != null) body.seed = params.seed;
  } else {
    body.size = size;
    if (quality && quality !== "auto") body.quality = quality;
    if (config.dialect === "zhipu") {
      body.watermark_enabled = params.watermarkEnabled ?? config.watermarkEnabled;
    } else if (config.dialect === "openai") {
      body.n = 1;
    }
  }

  const headers = { ...authHeaders(config), "Content-Type": "application/json" };
  const log = startLog("POST", url, headers, body);
  const started = performance.now();
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: opts?.signal,
  });
  const data = await finishJson(log, response, started, opts?.onLog);

  if (asyncMode) {
    const taskId = String(
      (data as { id?: string }).id ??
        (data as { request_id?: string }).request_id ??
        "",
    );
    if (!taskId) throw new Error("异步文生图未返回任务 id");
    const polled = await pollZhipuResult(config, taskId, opts);
    const urls = extractImageUrls(polled);
    return { mode: "async", urls, taskId, raw: polled };
  }

  return {
    mode: "sync",
    urls: extractImageUrls(data),
    b64Json: extractB64(data),
    raw: data,
  };
}

export function extractImageUrls(data: unknown): string[] {
  if (!data || typeof data !== "object") return [];
  const obj = data as {
    data?: Array<{ url?: string }>;
    images?: Array<{ url?: string }>;
    image_result?: Array<{ url?: string }>;
  };
  const fromData = (obj.data ?? []).map((x) => x.url).filter(Boolean) as string[];
  const fromImages = (obj.images ?? []).map((x) => x.url).filter(Boolean) as string[];
  const fromResult = (obj.image_result ?? [])
    .map((x) => x.url)
    .filter(Boolean) as string[];
  return [...fromData, ...fromImages, ...fromResult];
}

function extractB64(data: unknown): string[] | undefined {
  if (!data || typeof data !== "object") return undefined;
  const list = (data as { data?: Array<{ b64_json?: string }> }).data ?? [];
  const b64 = list.map((x) => x.b64_json).filter(Boolean) as string[];
  return b64.length ? b64 : undefined;
}

export async function synthesizeSpeech(
  config: MediaConfig,
  params: SpeechParams,
  opts?: { signal?: AbortSignal; onLog?: MediaLogFn },
): Promise<SpeechResult> {
  const url =
    config.dialect === "zhipu"
      ? zhipuSpeechUrl(config.baseUrl)
      : openaiSpeechUrl(config.baseUrl);

  const format = params.responseFormat || config.ttsFormat;
  const model = params.model || config.ttsModel;
  let voice = params.voice || config.ttsVoice;
  if (config.dialect === "siliconflow") {
    voice = resolveSiliconflowVoice(model, voice);
  }

  const body: Record<string, unknown> = {
    model,
    input: params.input,
    voice,
  };
  if (config.dialect === "zhipu") {
    body.response_format = format === "mp3" ? "wav" : format;
    body.watermark_enabled = config.watermarkEnabled;
    if (params.speed != null) body.speed = params.speed;
  } else {
    body.response_format = format;
    if (params.speed != null) body.speed = params.speed;
  }
  if (config.dialect === "siliconflow") {
    const gain = params.gain ?? config.ttsGain;
    if (gain !== 0) body.gain = gain;
    if (params.sampleRate != null) body.sample_rate = params.sampleRate;
  }

  const headers = { ...authHeaders(config), "Content-Type": "application/json" };
  const log = startLog("POST", url, headers, body);
  const started = performance.now();
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: opts?.signal,
  });
  log.status = response.status;
  log.latencyMs = Math.round(performance.now() - started);

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    log.response = errBody.slice(0, 2000);
    log.error = `HTTP ${response.status}`;
    opts?.onLog?.(log);
    throw new Error(errBody || `TTS 失败 HTTP ${response.status}`);
  }

  const buf = await response.arrayBuffer();
  const mime =
    response.headers.get("content-type") ||
    (format === "wav" || format === "pcm" ? "audio/wav" : `audio/${format}`);
  log.response = { binary: true, bytes: buf.byteLength, mimeType: mime };
  opts?.onLog?.(log);
  return { blob: new Blob([buf], { type: mime }), mimeType: mime, rawSize: buf.byteLength };
}

export async function cloneVoice(
  config: MediaConfig,
  params: VoiceCloneParams,
  opts?: { signal?: AbortSignal; onLog?: MediaLogFn },
): Promise<VoiceCloneResult> {
  if (config.dialect === "siliconflow") {
    return uploadSiliconflowVoice(config, params, opts);
  }
  if (config.dialect !== "zhipu") {
    throw new Error("音色复刻目前支持「智谱」与「硅基流动」方言");
  }

  const fileId = await uploadZhipuFile(config, params.file, "voice-clone-input", opts);
  const url = zhipuVoiceCloneUrl(config.baseUrl);
  const body = {
    model: params.model || "glm-tts-clone",
    voice_name: params.voiceName,
    input: params.input,
    file_id: fileId,
    text: params.text || undefined,
  };
  const headers = { ...authHeaders(config), "Content-Type": "application/json" };
  const log = startLog("POST", url, headers, body);
  const started = performance.now();
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: opts?.signal,
  });
  const data = (await finishJson(log, response, started, opts?.onLog)) as {
    voice?: string;
    file_id?: string;
  };
  if (!data.voice) throw new Error("复刻成功但未返回 voice id");
  return {
    voice: data.voice,
    fileId,
    previewFileId: data.file_id,
    raw: data,
  };
}

/** 硅基：POST /v1/uploads/audio/voice → uri 用作 TTS voice */
async function uploadSiliconflowVoice(
  config: MediaConfig,
  params: VoiceCloneParams,
  opts?: { signal?: AbortSignal; onLog?: MediaLogFn },
): Promise<VoiceCloneResult> {
  const url = siliconflowVoiceUploadUrl(config.baseUrl);
  const form = new FormData();
  form.append("file", params.file);
  form.append("model", params.model || config.ttsModel);
  form.append("customName", params.voiceName);
  if (params.text) form.append("text", params.text);

  const headers = authHeaders(config);
  const log = startLog("POST", url, headers, {
    model: params.model || config.ttsModel,
    customName: params.voiceName,
    fileName: params.file.name,
    size: params.file.size,
  });
  const started = performance.now();
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: form,
    signal: opts?.signal,
  });
  const data = (await finishJson(log, response, started, opts?.onLog)) as {
    uri?: string;
    voice?: string;
  };
  const voice = data.uri || data.voice;
  if (!voice) throw new Error("音色上传成功但未返回 uri");
  return { voice, raw: data };
}

async function uploadZhipuFile(
  config: MediaConfig,
  file: File,
  purpose: string,
  opts?: { signal?: AbortSignal; onLog?: MediaLogFn },
): Promise<string> {
  const url = zhipuFilesUrl(config.baseUrl);
  const form = new FormData();
  form.append("file", file);
  form.append("purpose", purpose);
  const headers = authHeaders(config);
  const log = startLog("POST", url, headers, {
    purpose,
    fileName: file.name,
    size: file.size,
  });
  const started = performance.now();
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: form,
    signal: opts?.signal,
  });
  const data = (await finishJson(log, response, started, opts?.onLog)) as {
    id?: string;
  };
  if (!data.id) throw new Error("文件上传未返回 id");
  return data.id;
}

export async function asyncChatCompletion(
  config: MediaConfig,
  params: AsyncChatParams,
  opts?: { signal?: AbortSignal; onLog?: MediaLogFn },
): Promise<AsyncChatResult> {
  if (config.dialect !== "zhipu") {
    throw new Error("异步对话目前仅「智谱」方言实现");
  }
  const url = zhipuAsyncChatUrl(config.baseUrl);
  const body: Record<string, unknown> = {
    model: params.model,
    messages: params.messages,
  };
  if (params.temperature != null) body.temperature = params.temperature;
  if (params.maxTokens != null) body.max_tokens = params.maxTokens;

  const headers = { ...authHeaders(config), "Content-Type": "application/json" };
  const log = startLog("POST", url, headers, body);
  const started = performance.now();
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: opts?.signal,
  });
  const data = (await finishJson(log, response, started, opts?.onLog)) as {
    id?: string;
  };
  const taskId = String(data.id ?? "");
  if (!taskId) throw new Error("异步对话未返回任务 id");

  const polled = await pollZhipuResult(config, taskId, opts);
  const content = extractChatContent(polled);
  return { taskId, content, raw: polled };
}

export async function generateVideo(
  config: MediaConfig,
  params: VideoGenParams,
  opts?: {
    signal?: AbortSignal;
    onLog?: MediaLogFn;
    pollIntervalMs?: number;
    pollTimeoutMs?: number;
  },
): Promise<VideoGenResult> {
  if (config.dialect !== "siliconflow") {
    throw new Error("视频生成目前仅「硅基流动」方言实现");
  }
  const model = params.model || config.videoModel;
  const imageSize = params.imageSize || config.videoSize;
  const ref = params.image || config.refImage;
  const isI2V = /I2V/i.test(model);
  if (isI2V && !ref) {
    throw new Error("图生视频（I2V）模型需要参考图 URL 或 data URL");
  }

  const submitUrl = siliconflowVideoSubmitUrl(config.baseUrl);
  const body: Record<string, unknown> = {
    model,
    prompt: params.prompt,
    image_size: imageSize,
  };
  const neg = params.negativePrompt ?? config.negativePrompt;
  if (neg) body.negative_prompt = neg;
  if (ref) body.image = ref;
  if (params.seed != null) body.seed = params.seed;

  const headers = { ...authHeaders(config), "Content-Type": "application/json" };
  const log = startLog("POST", submitUrl, headers, body);
  const started = performance.now();
  const response = await fetch(submitUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: opts?.signal,
  });
  const data = (await finishJson(log, response, started, opts?.onLog)) as {
    requestId?: string;
    request_id?: string;
  };
  const requestId = String(data.requestId ?? data.request_id ?? "");
  if (!requestId) throw new Error("视频提交未返回 requestId");

  const polled = await pollSiliconflowVideo(config, requestId, opts);
  return {
    requestId,
    urls: extractVideoUrls(polled),
    raw: polled,
  };
}

export async function pollSiliconflowVideo(
  config: MediaConfig,
  requestId: string,
  opts?: {
    signal?: AbortSignal;
    onLog?: MediaLogFn;
    pollIntervalMs?: number;
    pollTimeoutMs?: number;
  },
): Promise<unknown> {
  return pollUntil(
    async () => {
      const url = siliconflowVideoStatusUrl(config.baseUrl);
      const headers = { ...authHeaders(config), "Content-Type": "application/json" };
      const body = { requestId };
      const log = startLog("POST", url, headers, body);
      const started = performance.now();
      const response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: opts?.signal,
      });
      const data = await finishJson(log, response, started, opts?.onLog);
      const status = String(
        (data as { status?: string }).status ??
          (data as { data?: { status?: string } }).data?.status ??
          "",
      );
      const done = status === "Succeed" || status === "Failed";
      if (status === "Failed") {
        const reason =
          (data as { reason?: string }).reason ||
          (data as { message?: string }).message ||
          "视频生成失败";
        throw new Error(String(reason));
      }
      return { done, status, value: done ? data : undefined, raw: data };
    },
    {
      signal: opts?.signal,
      intervalMs: opts?.pollIntervalMs ?? 3000,
      timeoutMs: opts?.pollTimeoutMs ?? 600_000,
    },
  );
}

export function extractVideoUrls(data: unknown): string[] {
  if (!data || typeof data !== "object") return [];
  const results = (data as { results?: { videos?: Array<{ url?: string }> } }).results;
  const videos = results?.videos ?? [];
  return videos.map((v) => v.url).filter(Boolean) as string[];
}

export async function pollZhipuResult(
  config: MediaConfig,
  taskId: string,
  opts?: { signal?: AbortSignal; onLog?: MediaLogFn },
): Promise<unknown> {
  return pollUntil(async () => {
    const url = zhipuAsyncResultUrl(config.baseUrl, taskId);
    const headers = authHeaders(config);
    const log = startLog("GET", url, headers, null);
    const started = performance.now();
    const response = await fetch(url, {
      method: "GET",
      headers,
      signal: opts?.signal,
    });
    const data = await finishJson(log, response, started, opts?.onLog);
    const status = String(
      (data as { task_status?: string }).task_status ??
        ((data as { choices?: unknown }).choices ? "SUCCESS" : "PROCESSING"),
    );
    const done = status === "SUCCESS" || Boolean((data as { choices?: unknown }).choices);
    return { done, status, value: done ? data : undefined, raw: data };
  }, { signal: opts?.signal });
}

function extractChatContent(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const choices = (data as { choices?: Array<{ message?: { content?: unknown } }> })
    .choices;
  const content = choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((p) =>
        p && typeof p === "object" && "text" in p
          ? String((p as { text?: string }).text ?? "")
          : "",
      )
      .join("");
  }
  return "";
}
