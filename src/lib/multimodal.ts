import type { ApiMessage, AttachmentKind, ChatAttachment } from "@/types";

export const MAX_ATTACHMENT_BYTES = 12 * 1024 * 1024; // 12MB
export const MAX_ATTACHMENTS = 6;

/** Vision APIs typically accept these image MIME types */
const ANTHROPIC_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

const EXT_MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",
  svg: "image/svg+xml",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
  pdf: "application/pdf",
};

export function classifyAttachment(
  mimeType: string,
  fileName: string,
): AttachmentKind {
  const mime = mimeType.toLowerCase();
  const name = fileName.toLowerCase();
  if (mime.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name)) {
    return "image";
  }
  if (
    mime.startsWith("video/") ||
    /\.(mp4|webm|mov|mkv|avi)$/i.test(name)
  ) {
    return "video";
  }
  return "file";
}

/** Normalize browser quirks: image/jpg, empty type, octet-stream + extension */
export function normalizeMimeType(mimeType: string, fileName: string): string {
  let mime = (mimeType || "").trim().toLowerCase();
  if (mime === "image/jpg") mime = "image/jpeg";

  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  const fromExt = EXT_MIME[ext];

  if (
    !mime ||
    mime === "application/octet-stream" ||
    mime === "binary/octet-stream"
  ) {
    return fromExt ?? mime ?? "application/octet-stream";
  }

  // Extension says image but mime is wrong / generic
  if (fromExt?.startsWith("image/") && !mime.startsWith("image/")) {
    return fromExt;
  }

  return mime;
}

export function parseDataUrl(dataUrl: string): {
  mediaType: string;
  data: string;
} | null {
  // data:image/png;base64,xxx
  // data:image/png;charset=utf-8;base64,xxx
  const m =
    /^data:([^;,]+)(?:;charset=[^;,]+)?;base64,([\s\S]+)$/i.exec(dataUrl);
  if (!m) return null;
  let mediaType = m[1]!.trim().toLowerCase();
  if (mediaType === "image/jpg") mediaType = "image/jpeg";
  return { mediaType, data: m[2]!.replace(/\s+/g, "") };
}

/** Ensure data URL MIME matches normalized type (fixes empty File.type → octet-stream) */
export function ensureDataUrlMime(dataUrl: string, mimeType: string): string {
  const parsed = parseDataUrl(dataUrl);
  if (!parsed) return dataUrl;
  if (parsed.mediaType === mimeType) return dataUrl;
  return `data:${mimeType};base64,${parsed.data}`;
}

export function anthropicImageMediaType(mimeType: string): string | null {
  const mime = normalizeMimeType(mimeType, "");
  if (ANTHROPIC_IMAGE_TYPES.has(mime)) return mime;
  if (mime === "image/jpg") return "image/jpeg";
  // bmp/svg etc. not accepted by Anthropic Messages vision
  return null;
}

/** Anthropic 建议长边约 1568；过大图常被中转静默丢掉 */
export const VISION_MAX_EDGE = 1568;
/** 压缩后 base64 字符数上限（约 3.5MB 原始） */
export const VISION_MAX_BASE64_CHARS = 3_500_000;

export function estimateDataUrlBytes(dataUrl: string): number {
  const parsed = parseDataUrl(dataUrl);
  if (!parsed) return dataUrl.length;
  return Math.floor((parsed.data.length * 3) / 4);
}

/**
 * 将图片压到识图友好尺寸/体积。GIF 不动（保动画）；其余可转 JPEG。
 */
export async function compressImageForVision(
  dataUrl: string,
  fileName: string,
): Promise<{ dataUrl: string; mimeType: string }> {
  const parsed = parseDataUrl(dataUrl);
  if (!parsed) return { dataUrl, mimeType: "image/png" };

  const mime = normalizeMimeType(parsed.mediaType, fileName);
  if (mime === "image/gif") {
    return { dataUrl: ensureDataUrlMime(dataUrl, mime), mimeType: mime };
  }
  if (mime === "image/svg+xml") {
    throw new Error("暂不支持 SVG 识图，请转换为 PNG / JPEG / WebP / GIF 后再试");
  }

  // 已足够小则跳过
  if (
    parsed.data.length <= VISION_MAX_BASE64_CHARS &&
    ANTHROPIC_IMAGE_TYPES.has(mime)
  ) {
    // 仍可能超分辨率，继续走 canvas 缩放
  }

  if (typeof createImageBitmap === "undefined" && typeof Image === "undefined") {
    return { dataUrl: ensureDataUrlMime(dataUrl, mime), mimeType: mime };
  }

  const blob = await (await fetch(dataUrl)).blob();
  const bitmap = await createImageBitmap(blob);
  try {
    const scale = Math.min(
      1,
      VISION_MAX_EDGE / Math.max(bitmap.width, bitmap.height),
    );
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { dataUrl: ensureDataUrlMime(dataUrl, mime), mimeType: mime };
    }
    ctx.drawImage(bitmap, 0, 0, w, h);

    const qualities = [0.88, 0.75, 0.6, 0.45];
    let best = canvas.toDataURL("image/jpeg", qualities[0]);
    for (const q of qualities) {
      const next = canvas.toDataURL("image/jpeg", q);
      best = next;
      const p = parseDataUrl(next);
      if (p && p.data.length <= VISION_MAX_BASE64_CHARS) break;
    }
    return { dataUrl: best, mimeType: "image/jpeg" };
  } finally {
    bitmap.close();
  }
}

/** 含图/视频的末条 user 消息：可只保留该轮，避免多轮历史干扰中转 */
export function isolateVisionHistory(history: ApiMessage[]): ApiMessage[] {
  if (!history.length) return history;
  const last = history[history.length - 1]!;
  if (last.role !== "user") return history;
  const hasMedia = last.attachments?.some(
    (a) => a.kind === "image" || a.kind === "video",
  );
  if (!hasMedia) return history;
  return [last];
}

export function readFileAsAttachment(file: File): Promise<ChatAttachment> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_ATTACHMENT_BYTES) {
      reject(
        new Error(
          `文件过大（${file.name}），请控制在 ${Math.floor(MAX_ATTACHMENT_BYTES / 1024 / 1024)}MB 以内`,
        ),
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      void (async () => {
        try {
          const rawUrl = String(reader.result ?? "");
          if (!rawUrl.startsWith("data:")) {
            reject(new Error("读取文件失败"));
            return;
          }
          const kind = classifyAttachment(file.type || "", file.name);
          let mimeType = normalizeMimeType(
            file.type || parseDataUrl(rawUrl)?.mediaType || "",
            file.name,
          );
          let dataUrl = ensureDataUrlMime(rawUrl, mimeType);

          if (kind === "image") {
            const compressed = await compressImageForVision(dataUrl, file.name);
            dataUrl = compressed.dataUrl;
            mimeType = compressed.mimeType;
          }

          resolve({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: file.name,
            mimeType,
            size: estimateDataUrlBytes(dataUrl),
            kind,
            dataUrl,
          });
        } catch (e) {
          reject(e instanceof Error ? e : new Error("读取附件失败"));
        }
      })();
    };
    reader.onerror = () => reject(new Error(`无法读取 ${file.name}`));
    reader.readAsDataURL(file);
  });
}

/** OpenAI Compatible：text + image_url / video_url / file */
export function toOpenAICompatibleContent(
  text: string,
  attachments?: ChatAttachment[],
): string | Array<Record<string, unknown>> {
  if (!attachments?.length) return text;
  const parts: Array<Record<string, unknown>> = [];
  const trimmed = text.trim();
  if (trimmed) parts.push({ type: "text", text: trimmed });

  for (const a of attachments) {
    if (a.kind === "image") {
      const url = ensureDataUrlMime(
        a.dataUrl,
        normalizeMimeType(a.mimeType, a.name),
      );
      parts.push({
        type: "image_url",
        image_url: { url, detail: "high" },
      });
    } else if (a.kind === "video") {
      parts.push({
        type: "video_url",
        video_url: { url: a.dataUrl },
      });
      parts.push({
        type: "text",
        text: `[附件:视频 ${a.name} (${a.mimeType})]`,
      });
    } else {
      parts.push({
        type: "file",
        file: {
          filename: a.name,
          file_data: a.dataUrl,
        },
      });
      parts.push({
        type: "text",
        text: `[附件:文件 ${a.name} (${a.mimeType})]`,
      });
    }
  }
  return parts;
}

/** Anthropic Messages content blocks（图片在前，便于识图） */
export function toAnthropicContent(
  text: string,
  attachments?: ChatAttachment[],
): string | Array<Record<string, unknown>> {
  if (!attachments?.length) return text;
  const parts: Array<Record<string, unknown>> = [];
  const trimmed = text.trim();
  const notes: string[] = [];

  for (const a of attachments) {
    const parsed = parseDataUrl(a.dataUrl);
    if (!parsed) {
      notes.push(`[无法解析附件 ${a.name}]`);
      continue;
    }

    const mime = normalizeMimeType(
      a.mimeType || parsed.mediaType,
      a.name,
    );

    if (a.kind === "image") {
      const mediaType = anthropicImageMediaType(mime);
      if (!mediaType) {
        notes.push(
          `[图片 ${a.name} 格式 ${mime} 不被 Anthropic 识图支持，请用 JPEG/PNG/GIF/WebP]`,
        );
        continue;
      }
      parts.push({
        type: "image",
        source: {
          type: "base64",
          media_type: mediaType,
          data: parsed.data,
        },
      });
    } else if (
      a.kind === "file" &&
      (mime === "application/pdf" || a.name.toLowerCase().endsWith(".pdf"))
    ) {
      parts.push({
        type: "document",
        source: {
          type: "base64",
          media_type: "application/pdf",
          data: parsed.data,
        },
      });
    } else {
      notes.push(
        `[附件:${a.kind} ${a.name} / ${mime}；当前 Anthropic 协议以文本占位，建议改用支持该媒体的网关]`,
      );
    }
  }

  if (trimmed) parts.push({ type: "text", text: trimmed });
  for (const n of notes) parts.push({ type: "text", text: n });

  if (!parts.length) {
    return trimmed || "（请分析附件）";
  }
  return parts;
}

/** Gemini parts */
export function toGeminiParts(
  text: string,
  attachments?: ChatAttachment[],
): Array<Record<string, unknown>> {
  const parts: Array<Record<string, unknown>> = [];
  const trimmed = text.trim();
  if (trimmed) parts.push({ text: trimmed });

  for (const a of attachments ?? []) {
    const parsed = parseDataUrl(a.dataUrl);
    if (!parsed) {
      parts.push({ text: `[无法解析附件 ${a.name}]` });
      continue;
    }
    const mime = normalizeMimeType(
      a.mimeType || parsed.mediaType,
      a.name,
    );
    if (a.kind === "image" || a.kind === "video" || a.kind === "file") {
      parts.push({
        inline_data: {
          mime_type: mime,
          data: parsed.data,
        },
      });
    }
  }
  if (!parts.length) parts.push({ text: "(空消息)" });
  return parts;
}

export function mapMessagesForOpenAI(
  messages: Array<{
    role: string;
    content: string;
    attachments?: ChatAttachment[];
  }>,
) {
  return messages.map((m) => ({
    role: m.role,
    content: toOpenAICompatibleContent(m.content, m.attachments),
  }));
}

export function mapMessagesForAnthropic(
  messages: Array<{
    role: "user" | "assistant";
    content: string;
    attachments?: ChatAttachment[];
  }>,
) {
  return messages.map((m) => ({
    role: m.role,
    content: toAnthropicContent(m.content, m.attachments),
  }));
}
