import { useEffect, useRef, useState, type ReactNode } from "react";
import { GlassSpecularButton } from "@/components/react-bits/GlassSpecularButton";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import { Switch } from "@/components/ui/switch";
import {
  MAX_ATTACHMENTS,
  readFileAsAttachment,
} from "@/lib/multimodal";
import type { ChatAttachment } from "@/types";

interface ComposerProps {
  disabled?: boolean;
  isSending: boolean;
  stream: boolean;
  onStreamChange: (stream: boolean) => void;
  onSend: (text: string, attachments: ChatAttachment[]) => void;
  onStop: () => void;
}

type UploadMode = "any" | "image" | "video" | "file";

const ACCEPT: Record<UploadMode, string> = {
  any: "image/*,video/*,.pdf,.txt,.json,.md,.csv,.doc,.docx,.xls,.xlsx,.zip",
  image: "image/*",
  video: "video/*",
  file: ".pdf,.txt,.json,.md,.csv,.doc,.docx,.xls,.xlsx,.zip,application/*",
};

export function Composer({
  disabled,
  isSending,
  stream,
  onStreamChange,
  onSend,
  onStop,
}: ComposerProps) {
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [attachError, setAttachError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [accept, setAccept] = useState(ACCEPT.any);
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onDoc(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [menuOpen]);

  async function addFiles(files: FileList | File[]) {
    setAttachError("");
    const list = Array.from(files);
    const room = MAX_ATTACHMENTS - attachments.length;
    if (room <= 0) {
      setAttachError(`最多 ${MAX_ATTACHMENTS} 个附件`);
      return;
    }
    try {
      const next = await Promise.all(
        list.slice(0, room).map((f) => readFileAsAttachment(f)),
      );
      setAttachments((prev) => [...prev, ...next]);
    } catch (e) {
      setAttachError(e instanceof Error ? e.message : "添加附件失败");
    }
  }

  function openPicker(mode: UploadMode) {
    setAccept(ACCEPT[mode]);
    setMenuOpen(false);
    window.setTimeout(() => fileRef.current?.click(), 0);
  }

  function submit() {
    const value = text.trim();
    if ((!value && attachments.length === 0) || isSending) return;
    onSend(value, attachments);
    setText("");
    setAttachments([]);
    setAttachError("");
    setMenuOpen(false);
  }

  const canSend = Boolean(text.trim() || attachments.length);

  return (
    <div className="glass-soft border-t border-white/40 px-3 py-3">
      {attachments.length > 0 ? (
        <div className="mx-auto mb-2 flex max-w-3xl flex-wrap gap-2 px-1">
          {attachments.map((a) => (
            <SpotlightCard
              key={a.id}
              className="relative flex !rounded-2xl items-center gap-2 px-2 py-1.5 text-xs"
              spotlightColor="rgba(45, 212, 191, 0.25)"
            >
              {a.kind === "image" ? (
                <img
                  src={a.dataUrl}
                  alt={a.name}
                  className="h-11 w-11 rounded-xl object-cover"
                />
              ) : a.kind === "video" ? (
                <video
                  src={a.dataUrl}
                  className="h-11 w-16 rounded-xl object-cover"
                  muted
                />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[10px] text-teal-800">
                  FILE
                </span>
              )}
              <span className="max-w-[120px] truncate text-slate-600" title={a.name}>
                {a.name}
              </span>
              <button
                type="button"
                className="cursor-target rounded-full px-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                onClick={() =>
                  setAttachments((prev) => prev.filter((x) => x.id !== a.id))
                }
              >
                ×
              </button>
            </SpotlightCard>
          ))}
        </div>
      ) : null}

      <div className="relative mx-auto max-w-3xl" ref={menuRef}>
        {menuOpen ? (
          <SpotlightCard
            className="absolute bottom-[calc(100%+10px)] left-0 z-30 w-[260px] overflow-hidden !rounded-3xl py-2"
            spotlightColor="rgba(255, 255, 255, 0.3)"
          >
            <MenuItem
              icon={<PaperclipIcon />}
              label="上传文件"
              onClick={() => openPicker("file")}
            />
            <MenuItem
              icon={<ImageIcon />}
              label="上传图片"
              badge="分析"
              onClick={() => openPicker("image")}
            />
            <MenuItem
              icon={<VideoIcon />}
              label="上传视频"
              onClick={() => openPicker("video")}
            />
            <div className="my-1.5 border-t border-slate-200/70" />
            <MenuItem
              icon={<MixedIcon />}
              label="上传任意附件"
              onClick={() => openPicker("any")}
            />
          </SpotlightCard>
        ) : null}

        <SpotlightCard
          className="flex items-end gap-2 !rounded-[28px] px-2 py-2 shadow-sm"
          spotlightColor="rgba(45, 212, 191, 0.2)"
        >
          <button
            type="button"
            disabled={disabled || isSending}
            aria-label={menuOpen ? "关闭菜单" : "打开附件菜单"}
            onClick={() => setMenuOpen((v) => !v)}
            className={`cursor-target mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40 ${
              menuOpen
                ? "bg-slate-800 text-white"
                : "bg-slate-100/80 text-slate-700 hover:bg-slate-200/90"
            }`}
          >
            {menuOpen ? <CloseIcon /> : <PlusIcon />}
          </button>

          <TextareaGrow
            value={text}
            disabled={disabled}
            placeholder="输入消息，或点 + 添加图片/文件/视频…"
            onChange={setText}
            onPasteFiles={(files) => void addFiles(files)}
            onSubmit={submit}
          />

          {isSending ? (
            <GlassSpecularButton
              type="button"
              size="compact"
              radius={999}
              onClick={onStop}
              tint="#fb7185"
              tintOpacity={0.85}
              textColor="#fff"
              baseColor="#be123c"
              lineColor="#fecdd3"
              className="mb-0.5 !px-3 !py-2.5"
            >
              停止
            </GlassSpecularButton>
          ) : (
            <GlassSpecularButton
              type="button"
              size="compact"
              radius={999}
              disabled={!canSend || disabled}
              onClick={submit}
              tint="#0f766e"
              tintOpacity={0.92}
              textColor="#fff"
              baseColor="#115e59"
              lineColor="#99f6e4"
              className="mb-0.5 !px-3 !py-2.5"
            >
              发送
            </GlassSpecularButton>
          )}
        </SpotlightCard>

        <input
          ref={fileRef}
          type="file"
          className="hidden"
          multiple
          accept={accept}
          onChange={(e) => {
            if (e.target.files?.length) void addFiles(e.target.files);
            e.target.value = "";
          }}
        />

        {attachError ? (
          <p className="mt-1.5 px-2 text-[11px] text-rose-600">{attachError}</p>
        ) : (
          <div className="mt-2 flex items-center justify-between gap-3 px-2">
            <label
              htmlFor="composer-stream"
              className="flex cursor-target items-center gap-2 text-[12px] text-slate-600"
            >
              <Switch
                id="composer-stream"
                checked={stream}
                disabled={isSending || disabled}
                onCheckedChange={onStreamChange}
              />
              <span className="select-none font-medium tracking-wide">
                流式输出
              </span>
              <span className="hidden text-[11px] font-normal text-slate-400 sm:inline">
                {stream ? "SSE 增量" : "整段返回"}
              </span>
            </label>
            <p className="text-right text-[11px] text-slate-400">
              Enter 发送 · 图片自动压缩识图
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function MenuItem({
  icon,
  label,
  badge,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  badge?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="cursor-target flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-800 transition-colors hover:bg-white/70"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100/90 text-slate-700">
        {icon}
      </span>
      <span className="flex-1 font-medium">{label}</span>
      {badge ? (
        <span className="rounded-full bg-slate-200/90 px-2 py-0.5 text-[10px] text-slate-600">
          {badge}
        </span>
      ) : null}
    </button>
  );
}

function TextareaGrow({
  value,
  disabled,
  placeholder,
  onChange,
  onPasteFiles,
  onSubmit,
}: {
  value: string;
  disabled?: boolean;
  placeholder: string;
  onChange: (v: string) => void;
  onPasteFiles: (files: FileList) => void;
  onSubmit: () => void;
}) {
  return (
    <textarea
      rows={1}
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      className="max-h-36 min-h-[40px] flex-1 resize-none bg-transparent py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
      onChange={(e) => {
        onChange(e.target.value);
        e.target.style.height = "auto";
        e.target.style.height = `${Math.min(e.target.scrollHeight, 144)}px`;
      }}
      onPaste={(e) => {
        const files = e.clipboardData?.files;
        if (files?.length) {
          e.preventDefault();
          onPasteFiles(files);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          onSubmit();
        }
      }}
    />
  );
}

function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function PaperclipIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M8 12.5l7.2-7.2a3 3 0 114.2 4.2L9 20a5 5 0 11-7.1-7.1l9.2-9.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="9" cy="10" r="1.5" fill="currentColor" />
      <path d="M3 16l5-4 4 3 3-2 6 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function VideoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="6" width="13" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 10l5-3v10l-5-3V10z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function MixedIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
