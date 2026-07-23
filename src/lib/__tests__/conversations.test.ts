import { beforeEach, describe, expect, it } from "vitest";
import {
  cloneConfig,
  createEmptyConversation,
  generateTitle,
  loadConversations,
  saveConversations,
  withUpdatedTitle,
  DEFAULT_CONVERSATION_TITLE,
} from "@/lib/conversations";
import {
  ACTIVE_CONVERSATION_KEY,
  CONVERSATIONS_STORAGE_KEY,
  DEFAULT_CONFIG,
} from "@/types";

describe("TR-20 自动标题", () => {
  it("由首条用户消息生成", () => {
    expect(generateTitle("帮我写一份周报")).toBe("帮我写一份周报");
    expect(generateTitle("a".repeat(40)).endsWith("…")).toBe(true);
  });

  it("withUpdatedTitle 在占位标题时更新", () => {
    const conv = createEmptyConversation();
    const updated = withUpdatedTitle(conv, [
      {
        id: "1",
        role: "user",
        content: "帮我写一份周报",
        createdAt: 1,
      },
    ]);
    expect(updated.title).toBe("帮我写一份周报");
    expect(updated.title).not.toBe(DEFAULT_CONVERSATION_TITLE);
  });
});

describe("TR-19 / TR-21 多对话存储与隔离", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("保存后可加载并保持 activeId", () => {
    const a = createEmptyConversation();
    a.title = "对话A";
    a.messages = [
      { id: "u1", role: "user", content: "A消息", createdAt: 1 },
    ];
    const b = createEmptyConversation();
    b.title = "对话B";
    b.messages = [
      { id: "u2", role: "user", content: "B消息", createdAt: 2 },
    ];
    saveConversations([a, b], a.id);

    const loaded = loadConversations();
    expect(loaded.activeId).toBe(a.id);
    expect(loaded.conversations).toHaveLength(2);
    const active = loaded.conversations.find((c) => c.id === loaded.activeId);
    expect(active?.messages[0]?.content).toBe("A消息");
  });

  it("会话消息互不串扰", () => {
    const a = withUpdatedTitle(createEmptyConversation(), [
      { id: "1", role: "user", content: "仅A", createdAt: 1 },
    ]);
    const b = withUpdatedTitle(createEmptyConversation(), [
      { id: "2", role: "user", content: "仅B", createdAt: 2 },
    ]);
    expect(a.messages[0]?.content).toBe("仅A");
    expect(b.messages[0]?.content).toBe("仅B");
    expect(a.id).not.toBe(b.id);
  });

  it("空存储会创建默认对话", () => {
    localStorage.removeItem(CONVERSATIONS_STORAGE_KEY);
    localStorage.removeItem(ACTIVE_CONVERSATION_KEY);
    const loaded = loadConversations();
    expect(loaded.conversations).toHaveLength(1);
    expect(loaded.activeId).toBe(loaded.conversations[0]!.id);
    expect(loaded.conversations[0]!.config.model).toBeTruthy();
  });

  it("每个对话可有独立 API 配置", () => {
    const a = createEmptyConversation(
      cloneConfig({
        ...DEFAULT_CONFIG,
        model: "deepseek-chat",
        apiUrl: "https://api.deepseek.com/v1/chat/completions",
      }),
    );
    const b = createEmptyConversation(
      cloneConfig({
        ...DEFAULT_CONFIG,
        model: "claude-sonnet-4-6",
        apiType: "anthropic_messages",
        apiUrl: "https://claude.example/v1/messages",
      }),
    );
    expect(a.config.model).toBe("deepseek-chat");
    expect(b.config.model).toBe("claude-sonnet-4-6");
    expect(a.config.apiUrl).not.toBe(b.config.apiUrl);

    saveConversations([a, b], b.id);
    const loaded = loadConversations();
    expect(loaded.conversations.find((c) => c.id === a.id)?.config.model).toBe(
      "deepseek-chat",
    );
    expect(loaded.conversations.find((c) => c.id === b.id)?.config.model).toBe(
      "claude-sonnet-4-6",
    );
  });
});
