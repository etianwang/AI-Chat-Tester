import { useState, type ReactNode } from "react";
import { Markdown } from "@/components/Markdown";
import { GlassSpecularButton } from "@/components/react-bits/GlassSpecularButton";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatTime } from "@/lib/utils";
import type { ChatAttachment, ChatMessage } from "@/types";

interface ChatPanelProps {
  title?: string;
  messages: ChatMessage[];
  error: string | null;
  isSending: boolean;
  onClear: () => void;
  onRegenerate: (assistantMessageId: string) => void;
}

export function ChatPanel({
  title,
  messages,
  error,
  isSending,
  onClear,
  onRegenerate,
}: ChatPanelProps) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="glass-header flex h-10 shrink-0 items-center justify-between px-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-slate-800">
            {title || "聊天记录"}
          </h2>
        </div>
        <GlassSpecularButton
          type="button"
          size="compact"
          radius={10}
          tintOpacity={0.28}
          textColor="#475569"
          onClick={onClear}
          disabled={messages.length === 0 || isSending}
        >
          清空
        </GlassSpecularButton>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="px-5 py-4 pb-10 sm:px-6">
          {messages.length === 0 ? (
            <p className="text-sm text-slate-400">
              在下方输入消息，开始调试 OpenAI Compatible API。
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isSending={isSending}
                  onRegenerate={() => onRegenerate(msg.id)}
                />
              ))}
            </div>
          )}
        </div>
      </ScrollArea>

      {error ? (
        <div className="border-t border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </div>
      ) : null}
    </div>
  );
}

function MessageBubble({
  message,
  isSending,
  onRegenerate,
}: {
  message: ChatMessage;
  isSending: boolean;
  onRegenerate: () => void;
}) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }

  return (
    <div className={`flex flex-col gap-1 ${isUser ? "items-end" : "items-start"}`}>
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <span className="font-medium text-slate-700">
          {isUser ? "👤 User" : "🤖 Assistant"}
        </span>
        <span>{formatTime(message.createdAt)}</span>
      </div>
      {isUser ? (
        <div className="max-w-[min(90%,52rem)] rounded-2xl bg-teal-700/90 px-4 py-3 text-sm text-white shadow-sm backdrop-blur-sm">
          <div className="space-y-2">
            {message.attachments?.length ? (
              <div className="flex flex-wrap gap-2">
                {message.attachments.map((a) => (
                  <AttachmentPreview key={a.id} attachment={a} light />
                ))}
              </div>
            ) : null}
            <p className="whitespace-pre-wrap break-words leading-relaxed">
              {message.content}
            </p>
          </div>
        </div>
      ) : (
        <SpotlightCard
          className="card-spotlight--inset max-w-[min(90%,52rem)] !rounded-2xl px-5 py-4 text-sm text-slate-800"
          spotlightColor="rgba(255, 255, 255, 0.35)"
        >
          <div className="min-w-0 space-y-3 overflow-visible">
            {message.thinking ? (
              <details className="glass-chip rounded-lg px-3 py-2 text-xs text-slate-600">
                <summary className="cursor-pointer select-none font-medium text-slate-500">
                  Thinking
                </summary>
                <pre className="mt-2 whitespace-pre-wrap break-words font-sans leading-relaxed">
                  {message.thinking}
                </pre>
              </details>
            ) : null}
            <Markdown content={message.content} />
          </div>
        </SpotlightCard>
      )}

      {!isUser ? (
        <div className="flex items-center gap-1 pl-0.5">
          <IconAction
            label="重新生成"
            disabled={isSending || !message.content}
            onClick={onRegenerate}
          >
            <RefreshIcon />
          </IconAction>
          <IconAction
            label={copied ? "已复制" : "复制"}
            disabled={!message.content}
            onClick={() => void copy()}
          >
            <CopyIcon />
          </IconAction>
        </div>
      ) : null}
    </div>
  );
}

function AttachmentPreview({
  attachment,
  light,
}: {
  attachment: ChatAttachment;
  light?: boolean;
}) {
  const frame = light
    ? "rounded border border-white/30 bg-black/20"
    : "glass-chip rounded";
  if (attachment.kind === "image") {
    return (
      <a href={attachment.dataUrl} target="_blank" rel="noreferrer">
        <img
          src={attachment.dataUrl}
          alt={attachment.name}
          className={`h-24 max-w-[200px] object-cover ${frame}`}
        />
      </a>
    );
  }
  if (attachment.kind === "video") {
    return (
      <video
        src={attachment.dataUrl}
        controls
        className={`h-28 max-w-[220px] ${frame}`}
      />
    );
  }
  return (
    <div className={`px-2 py-1 text-xs ${frame}`}>
      📄 {attachment.name}
    </div>
  );
}

function IconAction({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="cursor-target inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-white/50 hover:text-slate-800 disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function RefreshIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M20 12a8 8 0 1 1-2.2-5.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M20 5v5h-5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="9"
        y="9"
        width="11"
        height="11"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M5 15V6a2 2 0 0 1 2-2h9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
