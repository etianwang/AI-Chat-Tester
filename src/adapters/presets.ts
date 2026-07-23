import type { ApiConfig, ApiType } from "@/types";

export interface ProviderPreset {
  id: string;
  label: string;
  group: "protocol" | "china" | "global";
  apiType: ApiType;
  apiUrl: string;
  model: string;
  /** 仅展示说明 */
  note?: string;
}

export const PROVIDER_PRESETS: ProviderPreset[] = [
  // —— 协议格式 ——
  {
    id: "openai_chat",
    label: "OpenAI Chat",
    group: "protocol",
    apiType: "openai_chat",
    apiUrl: "https://api.openai.com/v1/chat/completions",
    model: "gpt-4.1",
  },
  {
    id: "openai_responses",
    label: "OpenAI Responses",
    group: "protocol",
    apiType: "openai_responses",
    apiUrl: "https://api.openai.com/v1/responses",
    model: "gpt-4.1",
  },
  {
    id: "azure_openai",
    label: "Azure OpenAI",
    group: "protocol",
    apiType: "azure_openai",
    apiUrl:
      "https://YOUR_RESOURCE.openai.azure.com/openai/deployments/YOUR_DEPLOYMENT/chat/completions",
    model: "gpt-4o",
    note: "请替换资源名与部署名；缺 /chat/completions 时会自动补；api-version 在下方可改",
  },
  {
    id: "anthropic_messages",
    label: "Anthropic Claude",
    group: "protocol",
    apiType: "anthropic_messages",
    apiUrl: "https://api.anthropic.com/v1/messages",
    model: "claude-sonnet-4-20250514",
  },
  {
    id: "gemini",
    label: "Google Gemini",
    group: "protocol",
    apiType: "gemini",
    apiUrl: "https://generativelanguage.googleapis.com/v1beta",
    model: "gemini-2.0-flash",
    note: "URL 为基础地址即可，自动补 /v1beta 并拼 model 路径",
  },
  {
    id: "ollama",
    label: "Ollama",
    group: "protocol",
    apiType: "ollama",
    apiUrl: "http://127.0.0.1:11434",
    model: "llama3.2",
    note: "可只填主机地址，自动补 /api/chat",
  },
  {
    id: "openai_compatible",
    label: "自定义 OpenAI 兼容",
    group: "protocol",
    apiType: "openai_chat",
    apiUrl: "https://example.com",
    model: "your-model",
    note: "可只填 base URL，发送时自动补 /v1/chat/completions",
  },
  {
    id: "anthropic_compatible",
    label: "自定义 Anthropic 兼容",
    group: "protocol",
    apiType: "anthropic_messages",
    apiUrl: "https://example.com",
    model: "claude-sonnet-4-20250514",
    note: "可只填 base URL，发送时自动补 /v1/messages；需目标站允许浏览器 CORS",
  },
  {
    id: "gemini_compatible",
    label: "自定义 Gemini 兼容",
    group: "protocol",
    apiType: "gemini",
    apiUrl: "https://example.com",
    model: "gemini-2.0-flash",
    note: "可只填 base URL，自动补 /v1beta 并拼 models/{model}:generateContent",
  },

  // —— 国内常用 ——
  {
    id: "deepseek",
    label: "DeepSeek",
    group: "china",
    apiType: "openai_chat",
    apiUrl: "https://api.deepseek.com/v1/chat/completions",
    model: "deepseek-chat",
  },
  {
    id: "qwen",
    label: "通义千问 (DashScope 兼容模式)",
    group: "china",
    apiType: "openai_chat",
    apiUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
    model: "qwen-plus",
  },
  {
    id: "zhipu",
    label: "智谱 GLM",
    group: "china",
    apiType: "openai_chat",
    apiUrl: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
    model: "glm-4-flash",
  },
  {
    id: "moonshot",
    label: "Moonshot Kimi",
    group: "china",
    apiType: "openai_chat",
    apiUrl: "https://api.moonshot.cn/v1/chat/completions",
    model: "moonshot-v1-8k",
  },
  {
    id: "doubao",
    label: "豆包 (火山方舟)",
    group: "china",
    apiType: "openai_chat",
    apiUrl: "https://ark.cn-beijing.volces.com/api/v3/chat/completions",
    model: "doubao-pro-32k",
    note: "Model 请填方舟 Endpoint ID / 推理接入点",
  },
  {
    id: "siliconflow",
    label: "硅基流动 SiliconFlow",
    group: "china",
    apiType: "openai_chat",
    apiUrl: "https://api.siliconflow.cn/v1/chat/completions",
    model: "deepseek-ai/DeepSeek-V3",
  },
  {
    id: "baichuan",
    label: "百川 Baichuan",
    group: "china",
    apiType: "openai_chat",
    apiUrl: "https://api.baichuan-ai.com/v1/chat/completions",
    model: "Baichuan4-Turbo",
  },
  {
    id: "minimax",
    label: "MiniMax",
    group: "china",
    apiType: "openai_chat",
    apiUrl: "https://api.minimax.chat/v1/text/chatcompletion_v2",
    model: "MiniMax-Text-01",
  },
  {
    id: "yi",
    label: "零一万物 Yi",
    group: "china",
    apiType: "openai_chat",
    apiUrl: "https://api.lingyiwanwu.com/v1/chat/completions",
    model: "yi-lightning",
  },
  {
    id: "hunyuan",
    label: "腾讯混元",
    group: "china",
    apiType: "openai_chat",
    apiUrl: "https://api.hunyuan.cloud.tencent.com/v1/chat/completions",
    model: "hunyuan-turbo",
  },
  {
    id: "spark",
    label: "讯飞星火 (OpenAI 兼容)",
    group: "china",
    apiType: "openai_chat",
    apiUrl: "https://spark-api-open.xf-yun.com/v1/chat/completions",
    model: "generalv3.5",
  },
  {
    id: "stepfun",
    label: "阶跃星辰 StepFun",
    group: "china",
    apiType: "openai_chat",
    apiUrl: "https://api.stepfun.com/v1/chat/completions",
    model: "step-2-16k",
  },
  {
    id: "sensenova",
    label: "商汤日日新 SenseNova",
    group: "china",
    apiType: "openai_chat",
    apiUrl: "https://api.sensenova.cn/compatible-mode/v1/chat/completions",
    model: "SenseChat-5",
  },

  // —— 国际主流 / 聚合 ——
  {
    id: "openrouter",
    label: "OpenRouter",
    group: "global",
    apiType: "openai_chat",
    apiUrl: "https://openrouter.ai/api/v1/chat/completions",
    model: "openai/gpt-4.1",
  },
  {
    id: "groq",
    label: "Groq",
    group: "global",
    apiType: "openai_chat",
    apiUrl: "https://api.groq.com/openai/v1/chat/completions",
    model: "llama-3.3-70b-versatile",
  },
  {
    id: "together",
    label: "Together AI",
    group: "global",
    apiType: "openai_chat",
    apiUrl: "https://api.together.xyz/v1/chat/completions",
    model: "meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo",
  },
  {
    id: "mistral",
    label: "Mistral",
    group: "global",
    apiType: "openai_chat",
    apiUrl: "https://api.mistral.ai/v1/chat/completions",
    model: "mistral-large-latest",
  },
  {
    id: "fireworks",
    label: "Fireworks",
    group: "global",
    apiType: "openai_chat",
    apiUrl: "https://api.fireworks.ai/inference/v1/chat/completions",
    model: "accounts/fireworks/models/llama-v3p1-70b-instruct",
  },
];

export const PRESET_GROUPS: { id: ProviderPreset["group"]; label: string }[] = [
  { id: "protocol", label: "协议格式" },
  { id: "china", label: "国内常用" },
  { id: "global", label: "国际主流 / 聚合" },
];

export function getPreset(id: string): ProviderPreset | undefined {
  return PROVIDER_PRESETS.find((p) => p.id === id);
}

export function applyPreset(presetId: string): Partial<ApiConfig> | null {
  const preset = getPreset(presetId);
  if (!preset) return null;
  return {
    providerPreset: preset.id,
    apiType: preset.apiType,
    apiUrl: preset.apiUrl,
    model: preset.model,
  };
}
