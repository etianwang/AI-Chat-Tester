import { useState, type ReactNode } from "react";
import { createId } from "@/adapters/types";
import { BrandLogo } from "@/components/BrandLogo";
import { ChatPanel } from "@/components/ChatPanel";
import { Composer } from "@/components/Composer";
import { ConfigPanel } from "@/components/ConfigPanel";
import { ConversationSidebar } from "@/components/ConversationSidebar";
import { DebugPanel } from "@/components/DebugPanel";
import { MediaToolsPanel } from "@/components/MediaToolsPanel";
import { GlassSpecularButton } from "@/components/react-bits/GlassSpecularButton";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import TargetCursor from "@/components/react-bits/TargetCursor";
import { useChat } from "@/hooks/useChat";
import { useConversations } from "@/hooks/useConversations";
import { useRequestLog } from "@/hooks/useRequestLog";

const COLUMN_SPOTLIGHT = "rgba(45, 212, 191, 0.2)";

export default function App() {
  const sessions = useConversations();
  const { logs, lastUsage, pushLog, clearLogs } = useRequestLog();
  const chat = useChat({
    config: sessions.config,
    onLog: pushLog,
    messages: sessions.messages,
    setMessages: sessions.setActiveMessages,
  });
  const [showConfig, setShowConfig] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [showChats, setShowChats] = useState(false);
  const [showMedia, setShowMedia] = useState(false);
  const [mainTab, setMainTab] = useState<"chat" | "media">("chat");

  function handleNewChat() {
    sessions.createConversation();
    chat.setError(null);
    setShowChats(false);
  }

  function handleSelectChat(id: string) {
    if (chat.isSending) chat.stop();
    sessions.selectConversation(id);
    chat.setError(null);
    setShowChats(false);
  }

  function appendAssistantFromMedia(text: string) {
    if (!text.trim()) return;
    sessions.setActiveMessages((prev) => [
      ...prev,
      {
        id: createId(),
        role: "assistant",
        content: text,
        createdAt: Date.now(),
      },
    ]);
    setMainTab("chat");
    setShowMedia(false);
  }

  return (
    <div className="app-shell flex h-dvh max-h-dvh flex-col overflow-hidden text-slate-900">
      <TargetCursor
        spinDuration={2}
        hideDefaultCursor
        parallaxOn
        cursorColor="#0f766e"
        cursorColorOnTarget="#14b8a6"
      />

      <header className="glass-header flex h-11 shrink-0 items-center justify-between px-3 xl:hidden">
        <div className="flex items-center gap-2">
          <BrandLogo className="h-6 w-6" />
          <span className="text-sm font-semibold">自定义对话模型</span>
        </div>
        <div className="flex gap-1.5">
          <GlassSpecularButton
            type="button"
            size="compact"
            radius={10}
            onClick={() => setShowChats(true)}
          >
            对话
          </GlassSpecularButton>
          <GlassSpecularButton
            type="button"
            size="compact"
            radius={10}
            onClick={() => setShowConfig(true)}
          >
            配置
          </GlassSpecularButton>
          <GlassSpecularButton
            type="button"
            size="compact"
            radius={10}
            onClick={() => setShowMedia(true)}
          >
            多媒体
          </GlassSpecularButton>
          <GlassSpecularButton
            type="button"
            size="compact"
            radius={10}
            onClick={() => setShowDebug(true)}
          >
            日志
          </GlassSpecularButton>
        </div>
      </header>

      <div className="mx-auto grid min-h-0 w-full max-w-[1800px] flex-1 grid-cols-1 gap-0 overflow-hidden p-0 xl:grid-cols-[260px_300px_minmax(0,1fr)_300px] xl:gap-3 xl:p-3">
        <aside className="hidden min-h-0 overflow-hidden border-r xl:block xl:border-0">
          <SpotlightCard
            className="flex h-full min-h-0 flex-col overflow-hidden xl:rounded-2xl"
            spotlightColor={COLUMN_SPOTLIGHT}
          >
            <ConversationSidebar
              conversations={sessions.conversations}
              activeId={sessions.activeId}
              onNew={handleNewChat}
              onSelect={handleSelectChat}
              onDelete={sessions.deleteConversation}
            />
          </SpotlightCard>
        </aside>

        <aside className="hidden min-h-0 overflow-hidden border-r xl:block xl:border-0">
          <SpotlightCard
            className="flex h-full min-h-0 flex-col overflow-hidden xl:rounded-2xl"
            spotlightColor={COLUMN_SPOTLIGHT}
          >
            <ConfigPanel
              config={sessions.config}
              onChange={sessions.updateActiveConfig}
              onSave={sessions.persistActiveConfig}
              onReset={sessions.resetActiveConfig}
              onTest={() => void chat.probe()}
              savedHint={sessions.savedHint}
              testHint={chat.testHint}
              testing={chat.isTesting}
            />
          </SpotlightCard>
        </aside>

        <main className="min-h-0 overflow-hidden">
          <SpotlightCard
            className="flex h-full min-h-0 flex-col overflow-hidden xl:rounded-2xl"
            spotlightColor="rgba(125, 211, 252, 0.22)"
          >
            <div className="glass-header flex h-10 shrink-0 items-center gap-1.5 px-3">
              <button
                type="button"
                className={`cursor-target rounded-md px-2.5 py-1 text-xs font-medium ${
                  mainTab === "chat"
                    ? "bg-teal-700 text-white"
                    : "text-slate-600 hover:bg-white/50"
                }`}
                onClick={() => setMainTab("chat")}
              >
                聊天
              </button>
              <button
                type="button"
                className={`cursor-target rounded-md px-2.5 py-1 text-xs font-medium ${
                  mainTab === "media"
                    ? "bg-teal-700 text-white"
                    : "text-slate-600 hover:bg-white/50"
                }`}
                onClick={() => setMainTab("media")}
              >
                多媒体
              </button>
            </div>

            {mainTab === "chat" ? (
              <>
                <div className="min-h-0 flex-1 overflow-hidden">
                  <ChatPanel
                    title={sessions.active?.title}
                    messages={chat.messages}
                    error={chat.error}
                    isSending={chat.isSending}
                    onClear={chat.clearMessages}
                    onRegenerate={(id) => void chat.regenerate(id)}
                  />
                </div>
                <div className="shrink-0">
                  <Composer
                    isSending={chat.isSending}
                    stream={sessions.config.stream}
                    onStreamChange={(stream) =>
                      sessions.updateActiveConfig({ stream })
                    }
                    onSend={(t, files) => void chat.send(t, files)}
                    onStop={chat.stop}
                  />
                </div>
              </>
            ) : (
              <div className="min-h-0 flex-1 overflow-hidden">
                <MediaToolsPanel
                  chatApiKey={sessions.config.apiKey}
                  chatModel={sessions.config.model}
                  onLog={pushLog}
                  onAsyncChatResult={appendAssistantFromMedia}
                />
              </div>
            )}
          </SpotlightCard>
        </main>

        <aside className="hidden min-h-0 overflow-hidden border-l xl:block xl:border-0">
          <SpotlightCard
            className="flex h-full min-h-0 flex-col overflow-hidden xl:rounded-2xl"
            spotlightColor={COLUMN_SPOTLIGHT}
          >
            <DebugPanel
              config={sessions.config}
              onChange={sessions.updateActiveConfig}
              logs={logs}
              lastUsage={lastUsage}
              onClearLogs={clearLogs}
            />
          </SpotlightCard>
        </aside>
      </div>

      {showChats ? (
        <MobileDrawer title="对话列表" onClose={() => setShowChats(false)} side="left">
          <ConversationSidebar
            conversations={sessions.conversations}
            activeId={sessions.activeId}
            onNew={handleNewChat}
            onSelect={handleSelectChat}
            onDelete={sessions.deleteConversation}
          />
        </MobileDrawer>
      ) : null}

      {showConfig ? (
        <MobileDrawer title="API 配置" onClose={() => setShowConfig(false)}>
          <ConfigPanel
            config={sessions.config}
            onChange={sessions.updateActiveConfig}
            onSave={sessions.persistActiveConfig}
            onReset={sessions.resetActiveConfig}
            onTest={() => void chat.probe()}
            savedHint={sessions.savedHint}
            testHint={chat.testHint}
            testing={chat.isTesting}
          />
        </MobileDrawer>
      ) : null}

      {showMedia ? (
        <MobileDrawer title="多媒体工具" onClose={() => setShowMedia(false)}>
          <MediaToolsPanel
            chatApiKey={sessions.config.apiKey}
            chatModel={sessions.config.model}
            onLog={pushLog}
            onAsyncChatResult={appendAssistantFromMedia}
          />
        </MobileDrawer>
      ) : null}

      {showDebug ? (
        <MobileDrawer title="请求日志" onClose={() => setShowDebug(false)}>
          <DebugPanel
            config={sessions.config}
            onChange={sessions.updateActiveConfig}
            logs={logs}
            lastUsage={lastUsage}
            onClearLogs={clearLogs}
          />
        </MobileDrawer>
      ) : null}
    </div>
  );
}

function MobileDrawer({
  title,
  onClose,
  children,
  side = "right",
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  side?: "left" | "right";
}) {
  return (
    <div className="fixed inset-0 z-50 flex xl:hidden">
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/40"
        aria-label="关闭"
        onClick={onClose}
      />
      <SpotlightCard
        className={`glass-drawer relative flex h-full w-[min(100%,380px)] flex-col !rounded-none ${
          side === "left" ? "mr-auto" : "ml-auto"
        }`}
        spotlightColor={COLUMN_SPOTLIGHT}
      >
        <div className="glass-header flex h-11 shrink-0 items-center justify-between px-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          <GlassSpecularButton type="button" size="compact" radius={10} onClick={onClose}>
            关闭
          </GlassSpecularButton>
        </div>
        <div className="min-h-0 flex-1 overflow-auto">{children}</div>
      </SpotlightCard>
    </div>
  );
}
