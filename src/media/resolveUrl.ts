import type { MediaDialect } from "@/media/types";

/** 归一化 API 根路径（去掉末尾 / 与常见 chat 后缀） */
export function normalizeMediaBase(raw: string): string {
  let u = raw.trim().replace(/\/+$/, "");
  u = u.replace(/\/v1\/chat\/completions$/i, "");
  u = u.replace(/\/v1\/responses$/i, "");
  u = u.replace(/\/v1\/messages$/i, "");
  u = u.replace(/\/paas\/v4\/chat\/completions$/i, "");
  u = u.replace(/\/paas\/v4$/i, "");
  u = u.replace(/\/v1$/i, "");
  u = u.replace(/\/api$/i, (m, _o, s) => {
    // keep .../api for bigmodel (open.bigmodel.cn/api)
    if (/bigmodel\.cn/i.test(String(s))) return m;
    return "";
  });
  // bigmodel: ensure .../api remains
  if (/open\.bigmodel\.cn$/i.test(u)) u = `${u}/api`;
  return u.replace(/\/+$/, "");
}

export function joinUrl(base: string, path: string): string {
  const b = normalizeMediaBase(base);
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${b}${p}`;
}

/** OpenAI 风格路径 */
export function openaiImagesUrl(base: string): string {
  return joinUrl(base, "/v1/images/generations");
}

export function openaiSpeechUrl(base: string): string {
  return joinUrl(base, "/v1/audio/speech");
}

/** 智谱路径 */
export function zhipuImagesUrl(base: string, asyncMode: boolean): string {
  return joinUrl(
    base,
    asyncMode
      ? "/paas/v4/async/images/generations"
      : "/paas/v4/images/generations",
  );
}

export function zhipuSpeechUrl(base: string): string {
  return joinUrl(base, "/paas/v4/audio/speech");
}

export function zhipuFilesUrl(base: string): string {
  return joinUrl(base, "/paas/v4/files");
}

export function zhipuVoiceCloneUrl(base: string): string {
  return joinUrl(base, "/paas/v4/voice/clone");
}

export function zhipuAsyncChatUrl(base: string): string {
  return joinUrl(base, "/paas/v4/async/chat/completions");
}

export function zhipuAsyncResultUrl(base: string, id: string): string {
  return joinUrl(base, `/paas/v4/async-result/${encodeURIComponent(id)}`);
}

export function siliconflowVideoSubmitUrl(base: string): string {
  return joinUrl(base, "/v1/video/submit");
}

export function siliconflowVideoStatusUrl(base: string): string {
  return joinUrl(base, "/v1/video/status");
}

export function siliconflowVoiceUploadUrl(base: string): string {
  return joinUrl(base, "/v1/uploads/audio/voice");
}

export function defaultPathsForDialect(dialect: MediaDialect) {
  return {
    images:
      dialect === "zhipu"
        ? "/paas/v4/images/generations"
        : "/v1/images/generations",
    speech:
      dialect === "zhipu" ? "/paas/v4/audio/speech" : "/v1/audio/speech",
  };
}
