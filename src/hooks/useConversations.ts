import { useCallback, useEffect, useMemo, useState } from "react";
import {
  cloneConfig,
  createEmptyConversation,
  loadConversations,
  saveConversations,
  withUpdatedTitle,
} from "@/lib/conversations";
import { clearStoredConfig, saveConfig } from "@/lib/storage";
import { DEFAULT_CONFIG, type ApiConfig, type ChatMessage, type Conversation } from "@/types";

export function useConversations() {
  const initial = useMemo(() => loadConversations(), []);
  const [conversations, setConversations] = useState<Conversation[]>(
    initial.conversations,
  );
  const [activeId, setActiveId] = useState(initial.activeId);
  const [savedHint, setSavedHint] = useState("");

  useEffect(() => {
    saveConversations(conversations, activeId);
  }, [conversations, activeId]);

  const active = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? conversations[0],
    [conversations, activeId],
  );

  const config = active?.config ?? DEFAULT_CONFIG;

  const createConversation = useCallback(() => {
    setConversations((prev) => {
      const current = prev.find((c) => c.id === activeId);
      const next = createEmptyConversation(current?.config);
      setActiveId(next.id);
      return [next, ...prev];
    });
  }, [activeId]);

  const selectConversation = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const deleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => {
        const current = prev.find((c) => c.id === activeId);
        const next = prev.filter((c) => c.id !== id);
        if (!next.length) {
          const fresh = createEmptyConversation(current?.config);
          setActiveId(fresh.id);
          return [fresh];
        }
        setActiveId((cur) => (cur === id ? next[0]!.id : cur));
        return next;
      });
    },
    [activeId],
  );

  const setActiveMessages = useCallback(
    (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== activeId) return c;
          const messages =
            typeof updater === "function" ? updater(c.messages) : updater;
          return withUpdatedTitle(c, messages);
        }),
      );
    },
    [activeId],
  );

  const updateActiveConfig = useCallback(
    (patch: Partial<ApiConfig>) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== activeId) return c;
          return {
            ...c,
            config: cloneConfig({ ...c.config, ...patch }),
            updatedAt: Date.now(),
          };
        }),
      );
    },
    [activeId],
  );

  const persistActiveConfig = useCallback(() => {
    const current = conversations.find((c) => c.id === activeId);
    if (current) {
      // 同时记为「新对话默认配置」
      saveConfig(current.config);
    }
    setSavedHint("已保存到当前对话（并作为新对话默认）");
    window.setTimeout(() => setSavedHint(""), 2500);
  }, [activeId, conversations]);

  const resetActiveConfig = useCallback(() => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeId
          ? { ...c, config: cloneConfig(DEFAULT_CONFIG), updatedAt: Date.now() }
          : c,
      ),
    );
    clearStoredConfig();
    setSavedHint("已重置当前对话配置");
    window.setTimeout(() => setSavedHint(""), 2000);
  }, [activeId]);

  const renameConversation = useCallback((id: string, title: string) => {
    const t = title.trim();
    if (!t) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, title: t, updatedAt: Date.now() } : c,
      ),
    );
  }, []);

  const sorted = useMemo(
    () => [...conversations].sort((a, b) => b.updatedAt - a.updatedAt),
    [conversations],
  );

  return {
    conversations: sorted,
    activeId,
    active,
    messages: active?.messages ?? [],
    config,
    savedHint,
    createConversation,
    selectConversation,
    deleteConversation,
    setActiveMessages,
    updateActiveConfig,
    persistActiveConfig,
    resetActiveConfig,
    renameConversation,
  };
}
