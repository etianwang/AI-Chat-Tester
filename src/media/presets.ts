import type { MediaConfig, MediaPreset } from "@/media/types";
import { DEFAULT_MEDIA_CONFIG } from "@/media/types";

const OPENAI_CAPS = {
  imageSync: true,
  imageAsync: false,
  tts: true,
  voiceClone: false,
  asyncChat: false,
  video: false,
} as const;

const ZHIPU_CAPS = {
  imageSync: true,
  imageAsync: true,
  tts: true,
  voiceClone: true,
  asyncChat: true,
  video: false,
} as const;

const SILICONFLOW_CAPS = {
  imageSync: true,
  imageAsync: false,
  tts: true,
  voiceClone: true,
  asyncChat: false,
  video: true,
} as const;

export const MEDIA_PRESETS: MediaPreset[] = [
  {
    id: "openai",
    label: "OpenAI",
    group: "global",
    dialect: "openai",
    baseUrl: "https://api.openai.com",
    imageModel: "gpt-image-1",
    ttsModel: "gpt-4o-mini-tts",
    ttsVoice: "alloy",
    imageSize: "1024x1024",
    capabilities: { ...OPENAI_CAPS },
  },
  {
    id: "openai_compatible",
    label: "自定义 OpenAI 兼容",
    group: "protocol",
    dialect: "openai",
    baseUrl: "https://example.com",
    imageModel: "flux",
    ttsModel: "tts-1",
    ttsVoice: "alloy",
    note: "兼容 /v1/images/generations 与 /v1/audio/speech 的网关",
    capabilities: { ...OPENAI_CAPS },
  },
  {
    id: "azure_openai",
    label: "Azure OpenAI",
    group: "protocol",
    dialect: "openai",
    baseUrl: "https://YOUR_RESOURCE.openai.azure.com",
    imageModel: "dall-e-3",
    ttsModel: "tts",
    ttsVoice: "alloy",
    note: "请按部署填写完整 images/speech 路径到 Base，或使用兼容网关",
    capabilities: { ...OPENAI_CAPS },
  },
  {
    id: "zhipu",
    label: "智谱 BigModel",
    group: "china",
    dialect: "zhipu",
    baseUrl: "https://open.bigmodel.cn/api",
    imageModel: "glm-image",
    ttsModel: "glm-tts",
    ttsVoice: "tongtong",
    imageSize: "1280x1280",
    note: "支持同步/异步文生图、TTS、音色复刻、异步对话",
    capabilities: { ...ZHIPU_CAPS },
  },
  {
    id: "siliconflow",
    label: "硅基流动",
    group: "china",
    dialect: "siliconflow",
    baseUrl: "https://api.siliconflow.cn",
    imageModel: "black-forest-labs/FLUX.1-schnell",
    ttsModel: "FunAudioLLM/CosyVoice2-0.5B",
    ttsVoice: "FunAudioLLM/CosyVoice2-0.5B:alex",
    imageSize: "1024x1024",
    note: "image_size 生图、视频 submit/status、TTS Model:voice；可上传自定义音色",
    capabilities: { ...SILICONFLOW_CAPS },
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    group: "global",
    dialect: "openai",
    baseUrl: "https://openrouter.ai/api",
    imageModel: "google/gemini-2.5-flash-image-preview",
    ttsModel: "openai/gpt-4o-mini-tts",
    ttsVoice: "alloy",
    note: "以 OpenRouter 实际支持的图像/语音模型为准",
    capabilities: { ...OPENAI_CAPS },
  },
  {
    id: "groq",
    label: "Groq",
    group: "global",
    dialect: "openai",
    baseUrl: "https://api.groq.com/openai",
    imageModel: "",
    ttsModel: "playai-tts",
    ttsVoice: "Fritz-PlayAI",
    note: "Groq 以语音等能力为主；图像视账号开通情况",
    capabilities: {
      imageSync: false,
      imageAsync: false,
      tts: true,
      voiceClone: false,
      asyncChat: false,
      video: false,
    },
  },
];

export const MEDIA_PRESET_GROUPS = [
  { id: "protocol" as const, label: "协议 / 自定义" },
  { id: "china" as const, label: "国内" },
  { id: "global" as const, label: "国际" },
];

export function getMediaPreset(id: string): MediaPreset | undefined {
  return MEDIA_PRESETS.find((p) => p.id === id);
}

export function applyMediaPreset(id: string): Partial<MediaConfig> | null {
  const p = getMediaPreset(id);
  if (!p) return null;
  const patch: Partial<MediaConfig> = {
    dialect: p.dialect,
    baseUrl: p.baseUrl,
    imageModel: p.imageModel || DEFAULT_MEDIA_CONFIG.imageModel,
    ttsModel: p.ttsModel || DEFAULT_MEDIA_CONFIG.ttsModel,
    ttsVoice: p.ttsVoice || DEFAULT_MEDIA_CONFIG.ttsVoice,
    imageSize: p.imageSize || DEFAULT_MEDIA_CONFIG.imageSize,
    imageAsync: false,
  };
  if (p.dialect === "siliconflow") {
    patch.videoModel = DEFAULT_MEDIA_CONFIG.videoModel;
    patch.videoSize = DEFAULT_MEDIA_CONFIG.videoSize;
    patch.imageSteps = 20;
    patch.guidanceScale = 7.5;
    patch.batchSize = 1;
  }
  return patch;
}
