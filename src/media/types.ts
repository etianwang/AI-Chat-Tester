import type { RequestLogEntry } from "@/types";

/** 多媒体方言：OpenAI 兼容 / 智谱扩展 / 硅基流动 */
export type MediaDialect = "openai" | "zhipu" | "siliconflow";

export interface MediaConfig {
  dialect: MediaDialect;
  /** API 根，如 https://api.openai.com 或 https://api.siliconflow.cn */
  baseUrl: string;
  apiKey: string;
  imageModel: string;
  imageSize: string;
  imageQuality: string;
  imageAsync: boolean;
  /** 硅基等：负向提示 / 步数 / guidance / batch */
  negativePrompt: string;
  imageSteps: number;
  guidanceScale: number;
  batchSize: number;
  /** 图生图/图生视频参考图（URL 或 data URL） */
  refImage: string;
  videoModel: string;
  videoSize: string;
  ttsModel: string;
  ttsVoice: string;
  ttsFormat: "mp3" | "wav" | "pcm" | "opus" | "aac" | "flac";
  ttsGain: number;
  watermarkEnabled: boolean;
  customHeaders: string;
}

export const DEFAULT_MEDIA_CONFIG: MediaConfig = {
  dialect: "openai",
  baseUrl: "https://api.openai.com",
  apiKey: "",
  imageModel: "gpt-image-1",
  imageSize: "1024x1024",
  imageQuality: "auto",
  imageAsync: false,
  negativePrompt: "",
  imageSteps: 20,
  guidanceScale: 7.5,
  batchSize: 1,
  refImage: "",
  videoModel: "Wan-AI/Wan2.2-T2V-A14B",
  videoSize: "1280x720",
  ttsModel: "gpt-4o-mini-tts",
  ttsVoice: "alloy",
  ttsFormat: "mp3",
  ttsGain: 0,
  watermarkEnabled: true,
  customHeaders: "",
};

export interface MediaPreset {
  id: string;
  label: string;
  group: "protocol" | "china" | "global";
  dialect: MediaDialect;
  baseUrl: string;
  imageModel: string;
  ttsModel: string;
  ttsVoice: string;
  imageSize?: string;
  note?: string;
  /** 方言能力开关 */
  capabilities: {
    imageSync: boolean;
    imageAsync: boolean;
    tts: boolean;
    voiceClone: boolean;
    asyncChat: boolean;
    video: boolean;
  };
}

export type MediaLogFn = (entry: RequestLogEntry) => void;

export interface ImageGenParams {
  prompt: string;
  model?: string;
  size?: string;
  quality?: string;
  async?: boolean;
  watermarkEnabled?: boolean;
  negativePrompt?: string;
  numInferenceSteps?: number;
  guidanceScale?: number;
  batchSize?: number;
  /** 图生图参考图 */
  image?: string;
  seed?: number;
}

export interface ImageGenResult {
  mode: "sync" | "async";
  urls: string[];
  b64Json?: string[];
  taskId?: string;
  raw: unknown;
}

export interface SpeechParams {
  input: string;
  model?: string;
  voice?: string;
  responseFormat?: string;
  speed?: number;
  gain?: number;
  sampleRate?: number;
}

export interface SpeechResult {
  blob: Blob;
  mimeType: string;
  rawSize: number;
}

export interface VoiceCloneParams {
  voiceName: string;
  input: string;
  file: File;
  text?: string;
  model?: string;
}

export interface VoiceCloneResult {
  voice: string;
  fileId?: string;
  previewFileId?: string;
  raw: unknown;
}

export interface AsyncChatParams {
  model: string;
  messages: Array<{ role: string; content: unknown }>;
  temperature?: number;
  maxTokens?: number;
}

export interface AsyncChatResult {
  taskId: string;
  content: string;
  raw: unknown;
}

export interface VideoGenParams {
  prompt: string;
  model?: string;
  imageSize?: string;
  negativePrompt?: string;
  /** 图生视频必填（I2V 模型） */
  image?: string;
  seed?: number;
}

export interface VideoGenResult {
  requestId: string;
  urls: string[];
  raw: unknown;
}
