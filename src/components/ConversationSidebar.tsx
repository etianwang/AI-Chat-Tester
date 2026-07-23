import { BrandMark } from "@/components/BrandLogo";
import { GlassSpecularButton } from "@/components/react-bits/GlassSpecularButton";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import { ScrollArea } from "@/components/ui/scroll-area";
import { configSummary } from "@/lib/conversations";
import { formatTime } from "@/lib/utils";
import type { Conversation } from "@/types";

interface ConversationSidebarProps {
  conversations: Conversation[];
  activeId: string;
  onNew: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ConversationSidebar({
  conversations,
  activeId,
  onNew,
  onSelect,
  onDelete,
}: ConversationSidebarProps) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-transparent text-slate-900">
      <div className="flex items-center px-3 py-2.5">
        <BrandMark compact />
      </div>

      <div className="px-3 pb-2">
        <GlassSpecularButton
          type="button"
          className="w-full justify-start"
          radius={14}
          onClick={onNew}
        >
          <span className="text-base leading-none">＋</span>
          新对话
        </GlassSpecularButton>
      </div>

      <ScrollArea className="min-h-0 min-w-0 flex-1">
        <ul className="flex flex-col gap-2 px-3 pb-3">
          {conversations.map((c) => {
            const active = c.id === activeId;
            const summary = configSummary(c.config);
            return (
              <li key={c.id} className="min-w-0">
                <SpotlightCard
                  className={`card-spotlight--inset !rounded-xl ${
                    active ? "ring-1 ring-teal-500/40" : ""
                  }`}
                  spotlightColor="rgba(45, 212, 191, 0.28)"
                >
                  <div className="group relative min-w-0 px-3 py-2.5 pr-8 text-left text-sm">
                    <button
                      type="button"
                      className="cursor-target block w-full min-w-0 text-left"
                      onClick={() => onSelect(c.id)}
                      title={c.title}
                    >
                      <div className="line-clamp-2 break-words font-medium leading-snug text-slate-800">
                        {c.title}
                      </div>
                      <div
                        className="mt-1 truncate text-[11px] leading-snug text-teal-700/85"
                        title={summary}
                      >
                        {summary}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {formatTime(c.updatedAt)} · {c.messages.length} 条
                      </div>
                    </button>
                    <button
                      type="button"
                      className="cursor-target absolute right-1.5 top-1.5 rounded-md px-1.5 py-0.5 text-[11px] text-slate-400 opacity-0 hover:bg-white/80 hover:text-rose-600 group-hover:opacity-100"
                      title="删除对话"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`删除「${c.title}」？`)) {
                          onDelete(c.id);
                        }
                      }}
                    >
                      删
                    </button>
                  </div>
                </SpotlightCard>
              </li>
            );
          })}
        </ul>
      </ScrollArea>
    </div>
  );
}
