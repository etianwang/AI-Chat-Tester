import type { ApiType } from "@/types";
import { anthropicAdapter } from "./anthropicMessages";
import { azureOpenAIAdapter } from "./azureOpenAI";
import { geminiAdapter } from "./gemini";
import { ollamaAdapter } from "./ollama";
import { openaiChatAdapter } from "./openaiChat";
import { openaiResponsesAdapter } from "./openaiResponses";
import type { ChatAdapter } from "./types";

const ADAPTERS: Record<ApiType, ChatAdapter> = {
  openai_chat: openaiChatAdapter,
  openai_responses: openaiResponsesAdapter,
  anthropic_messages: anthropicAdapter,
  gemini: geminiAdapter,
  azure_openai: azureOpenAIAdapter,
  ollama: ollamaAdapter,
};

export function getAdapter(apiType: ApiType): ChatAdapter {
  return ADAPTERS[apiType] ?? openaiChatAdapter;
}

export { openaiChatAdapter, chatCompletionsAdapter } from "./openaiChat";
export * from "./presets";
