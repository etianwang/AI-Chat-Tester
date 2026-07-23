import { GlassSpecularButton } from "@/components/react-bits/GlassSpecularButton";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatTime } from "@/lib/utils";
import type { ApiConfig, RequestLogEntry, TokenUsage } from "@/types";

interface DebugPanelProps {
  config: ApiConfig;
  onChange: (patch: Partial<ApiConfig>) => void;
  logs: RequestLogEntry[];
  lastUsage: TokenUsage | null;
  onClearLogs: () => void;
}

export function DebugPanel({
  config,
  onChange,
  logs,
  lastUsage,
  onClearLogs,
}: DebugPanelProps) {
  const latest = logs[0] ?? null;

  return (
    <div className="flex h-full min-h-0 flex-col bg-transparent">
      <div className="glass-header relative z-10 flex items-center justify-between gap-2 overflow-hidden px-3 py-2">
        <h2 className="min-w-0 truncate text-sm font-semibold text-slate-800">
          请求日志 / 高级
        </h2>
        <GlassSpecularButton
          type="button"
          size="compact"
          radius={10}
          tintOpacity={0.28}
          textColor="#475569"
          onClick={onClearLogs}
        >
          清空日志
        </GlassSpecularButton>
      </div>

      <ScrollArea className="relative z-0 min-w-0 flex-1 p-3">
        <div className="flex min-w-0 flex-col gap-4 text-xs">
          <SpotlightCard
            className="card-spotlight--inset !rounded-xl px-3.5 py-3"
            spotlightColor="rgba(125, 211, 252, 0.25)"
          >
            <h3 className="mb-2 text-[13px] font-semibold leading-snug text-slate-700">
              Token 统计
            </h3>
            {lastUsage ? (
              <ul className="space-y-1.5 text-[12px] leading-relaxed text-slate-600">
                <li>Prompt: {lastUsage.promptTokens}</li>
                <li>Completion: {lastUsage.completionTokens}</li>
                <li>Total: {lastUsage.totalTokens}</li>
              </ul>
            ) : (
              <p className="text-[12px] leading-relaxed text-slate-400">暂无 usage</p>
            )}
          </SpotlightCard>

          <section className="space-y-2">
            <Label>自定义 Headers</Label>
            <Textarea
              rows={4}
              placeholder={'Authorization: Bearer xxx\nx-api-key: ...\n或 JSON 对象'}
              value={config.customHeaders}
              onChange={(e) => onChange({ customHeaders: e.target.value })}
            />
          </section>

          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="body-template">Body 模板</Label>
              <Switch
                id="body-template"
                checked={config.useBodyTemplate}
                onCheckedChange={(v) => onChange({ useBodyTemplate: v })}
              />
            </div>
            <Textarea
              rows={8}
              disabled={!config.useBodyTemplate}
              value={config.bodyTemplate}
              onChange={(e) => onChange({ bodyTemplate: e.target.value })}
              className="font-mono text-[11px]"
            />
            <p className="text-[11px] text-slate-400">
              占位符：{"{{model}}"} {"{{temperature}}"} {"{{max_tokens}}"}{" "}
              {"{{top_p}}"} {"{{stream}}"}；发送时自动注入 messages。
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-semibold text-slate-700">最近请求</h3>
            {!latest ? (
              <p className="text-slate-400">发送后将显示完整请求形态</p>
            ) : (
              <LogCard entry={latest} />
            )}
            {logs.length > 1 ? (
              <details className="rounded-md border border-slate-200 p-2">
                <summary className="cursor-pointer text-slate-600">
                  历史（{logs.length - 1}）
                </summary>
                <div className="mt-2 space-y-2">
                  {logs.slice(1).map((entry) => (
                    <LogCard key={entry.id} entry={entry} compact />
                  ))}
                </div>
              </details>
            ) : null}
          </section>
        </div>
      </ScrollArea>
    </div>
  );
}

function LogCard({
  entry,
  compact,
}: {
  entry: RequestLogEntry;
  compact?: boolean;
}) {
  return (
    <SpotlightCard
      className="card-spotlight--inset !rounded-xl px-3 py-2.5"
      spotlightColor="rgba(125, 211, 252, 0.22)"
    >
      <div className="space-y-2">
      <div className="flex flex-wrap gap-2 break-all text-slate-600">
        <span className="font-mono font-semibold text-sky-800">
          {entry.method}
        </span>
        <span className="min-w-0 flex-1 break-all">{entry.url}</span>
      </div>
      <div className="flex flex-wrap gap-3 text-slate-500">
        <span>Status: {entry.status ?? "—"}</span>
        <span>Latency: {entry.latencyMs != null ? `${entry.latencyMs} ms` : "—"}</span>
        <span>{formatTime(entry.createdAt)}</span>
      </div>
      {entry.error ? (
        <p className="text-rose-600">{entry.error}</p>
      ) : null}
      {!compact ? (
        <>
          <Block title="Headers" value={entry.headers} />
          <Block title="Body" value={entry.body} />
          <Block title="Response" value={entry.response} />
        </>
      ) : null}
      </div>
    </SpotlightCard>
  );
}

function Block({ title, value }: { title: string; value: unknown }) {
  const text =
    value == null
      ? "null"
      : typeof value === "string"
        ? value
        : JSON.stringify(value, null, 2);

  return (
    <div className="min-w-0">
      <p className="mb-1.5 font-medium text-slate-700">{title}</p>
      <pre className="max-h-72 min-w-0 overflow-x-auto overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-slate-900 px-3.5 py-3 font-mono text-[11px] leading-relaxed text-slate-100 [overflow-wrap:anywhere]">
        {text}
      </pre>
    </div>
  );
}
