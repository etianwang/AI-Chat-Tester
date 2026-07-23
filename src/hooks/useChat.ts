import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { sendChat, testConnection } from "@/adapters/client";
import { createId } from "@/adapters/types";
import { mapNetworkError } from "@/lib/errors";
import type {
  ApiConfig,
  ApiMessage,
  ChatAttachment,
  ChatMessage,
  RequestLogEntry,
} from "@/types";

interface UseChatOptions {
  config: ApiConfig;
  onLog: (entry: RequestLogEntry) => void;
  messages: ChatMessage[];
  setMessages: Dispatch<SetStateAction<ChatMessage[]>>;
}

export function useChat({ config, onLog, messages, setMessages }: UseChatOptions) {
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
  }, [setMessages]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsSending(false);
  }, []);

  const runRequest = useCallback(
    async (history: ApiMessage[], assistantId: string) => {
      const controller = new AbortController();
      abortRef.current = controller;
      setIsSending(true);
      setError(null);

      try {
        const result = await sendChat({
          config,
          history,
          signal: controller.signal,
          onLog,
          onDelta: (chunk) => {
            const text = typeof chunk.text === "string" ? chunk.text : "";
            const thinking =
              typeof chunk.thinking === "string" ? chunk.thinking : "";
            if (!text && !thinking) return;
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id !== assistantId) return m;
                return {
                  ...m,
                  content: text ? m.content + text : m.content,
                  thinking: thinking
                    ? (m.thinking ?? "") + thinking
                    : m.thinking,
                };
              }),
            );
          },
        });

        setMessages((prev) =>
          prev.map((m) => {
            if (m.id !== assistantId) return m;
            return {
              ...m,
              content: result.content || m.content,
              thinking: result.thinking || m.thinking,
            };
          }),
        );
      } catch (err) {
        const msg = mapNetworkError(err);
        if (msg !== "已停止生成") {
          setError(msg);
        }
      } finally {
        setIsSending(false);
        abortRef.current = null;
      }
    },
    [config, onLog, setMessages],
  );

  const send = useCallback(
    async (text: string, attachments: ChatAttachment[] = []) => {
      const content = text.trim();
      if ((!content && attachments.length === 0) || isSending) return;

      const userMsg: ChatMessage = {
        id: createId(),
        role: "user",
        content: content || (attachments.length ? "（请分析附件）" : ""),
        attachments: attachments.length ? attachments : undefined,
        createdAt: Date.now(),
      };
      const assistantMsg: ChatMessage = {
        id: createId(),
        role: "assistant",
        content: "",
        createdAt: Date.now(),
      };

      const current = messagesRef.current;
      const next = [...current, userMsg, assistantMsg];
      setMessages(next);

      const history: ApiMessage[] = next
        .filter((m) => m.id !== assistantMsg.id)
        .map((m) => ({
          role: m.role,
          content: m.content,
          attachments: m.attachments,
        }));

      await runRequest(history, assistantMsg.id);
    },
    [isSending, runRequest, setMessages],
  );

  const regenerate = useCallback(
    async (assistantMessageId?: string) => {
      if (isSending) return;
      const current = messagesRef.current;
      let targetId = assistantMessageId;
      if (!targetId) {
        const last = [...current].reverse().find((m) => m.role === "assistant");
        targetId = last?.id;
      }
      if (!targetId) return;

      const idx = current.findIndex((m) => m.id === targetId);
      if (idx < 0 || current[idx]?.role !== "assistant") return;

      // 截断到该条 assistant 之前，丢弃其后所有消息（含本条）
      const working = current.slice(0, idx);
      const lastUser = [...working].reverse().find((m) => m.role === "user");
      if (!lastUser) return;

      const assistantMsg: ChatMessage = {
        id: createId(),
        role: "assistant",
        content: "",
        createdAt: Date.now(),
      };
      const next = [...working, assistantMsg];
      setMessages(next);

    const history: ApiMessage[] = working.map((m) => ({
      role: m.role,
      content: m.content,
      attachments: m.attachments,
    }));
      await runRequest(history, assistantMsg.id);
    },
    [isSending, runRequest, setMessages],
  );

  const [testHint, setTestHint] = useState("");
  const [isTesting, setIsTesting] = useState(false);

  const probe = useCallback(async () => {
    setError(null);
    setTestHint("");
    setIsTesting(true);
    try {
      const result = await testConnection(config, onLog);
      const preview = (result.content || "").replace(/\s+/g, " ").trim();
      const short =
        preview.length > 48 ? `${preview.slice(0, 48)}…` : preview;
      setTestHint(
        short
          ? `测试成功：${short}`
          : "测试成功（已连通，无文本内容）",
      );
      window.setTimeout(() => setTestHint(""), 8000);
    } catch (err) {
      const msg = mapNetworkError(err);
      setError(msg);
      setTestHint(`测试失败：${msg}`);
      window.setTimeout(() => setTestHint(""), 8000);
    } finally {
      setIsTesting(false);
    }
  }, [config, onLog]);

  return {
    messages,
    isSending,
    isTesting,
    error,
    setError,
    testHint,
    send,
    stop,
    regenerate,
    clearMessages,
    probe,
  };
}
