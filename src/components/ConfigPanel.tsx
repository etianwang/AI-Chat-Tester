import type { ReactNode } from "react";
import {
  applyPreset,
  getPreset,
  PRESET_GROUPS,
  PROVIDER_PRESETS,
} from "@/adapters/presets";
import { GlassSpecularButton } from "@/components/react-bits/GlassSpecularButton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { ApiConfig, ApiType } from "@/types";

interface ConfigPanelProps {
  config: ApiConfig;
  onChange: (patch: Partial<ApiConfig>) => void;
  onSave: () => void;
  onReset: () => void;
  onTest: () => void;
  savedHint: string;
  testHint?: string;
  testing?: boolean;
}

const PROTOCOL_OPTIONS: { value: ApiType; label: string }[] = [
  { value: "openai_chat", label: "OpenAI Chat" },
  { value: "openai_responses", label: "OpenAI Responses" },
  { value: "anthropic_messages", label: "Anthropic" },
  { value: "gemini", label: "Gemini" },
  { value: "azure_openai", label: "Azure OpenAI" },
  { value: "ollama", label: "Ollama" },
];

export function ConfigPanel({
  config,
  onChange,
  onSave,
  onReset,
  onTest,
  savedHint,
  testHint,
  testing,
}: ConfigPanelProps) {
  const preset = getPreset(config.providerPreset);

  function handlePresetChange(presetId: string) {
    const patch = applyPreset(presetId);
    if (patch) onChange(patch);
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-2.5 overflow-auto bg-transparent p-3 pb-4">
      <h2 className="text-sm font-semibold text-slate-800">API 配置</h2>
      <p className="text-[11px] leading-snug text-slate-500">
        仅当前对话；切换对话会恢复各自 API。
      </p>

      <Field label="服务商预设">
        <select
          className="glass-input flex h-9 w-full min-w-0 rounded-md border px-2.5 pr-8 text-xs sm:text-sm"
          value={config.providerPreset}
          onChange={(e) => handlePresetChange(e.target.value)}
          title={preset?.label ?? config.providerPreset}
        >
          {PRESET_GROUPS.map((group) => (
            <optgroup key={group.id} label={group.label}>
              {PROVIDER_PRESETS.filter((p) => p.group === group.id).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        {preset?.note ? (
          <p className="text-[11px] leading-snug text-amber-700">{preset.note}</p>
        ) : null}
      </Field>

      <Field label="协议类型">
        <select
          className="glass-input flex h-9 w-full min-w-0 rounded-md border px-2.5 pr-8 text-xs sm:text-sm"
          value={config.apiType}
          onChange={(e) => {
            const apiType = e.target.value as ApiType;
            const presetByType: Partial<Record<ApiType, string>> = {
              openai_chat: "openai_compatible",
              openai_responses: "openai_responses",
              anthropic_messages: "anthropic_compatible",
              gemini: "gemini_compatible",
              azure_openai: "azure_openai",
              ollama: "ollama",
            };
            onChange({
              apiType,
              providerPreset: presetByType[apiType] ?? "openai_compatible",
            });
          }}
        >
          {PROTOCOL_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="API URL">
        <Input
          value={config.apiUrl}
          onChange={(e) => onChange({ apiUrl: e.target.value })}
        />
        <p className="text-[11px] text-slate-400">
          可只填 base URL；发送时按协议自动补全路径（已完整则不改）。
        </p>
      </Field>

      <Field label="API Key">
        <Input
          type="password"
          value={config.apiKey}
          onChange={(e) => onChange({ apiKey: e.target.value })}
          placeholder="sk-... / API Key"
          autoComplete="off"
        />
      </Field>

      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="remember-key">记住 SK</Label>
        <Switch
          id="remember-key"
          checked={config.rememberKey}
          onCheckedChange={(v) => onChange({ rememberKey: v })}
        />
      </div>

      <Field label="Model">
        <Input
          value={config.model}
          onChange={(e) => onChange({ model: e.target.value })}
        />
      </Field>

      {config.apiType === "azure_openai" ? (
        <Field label="Azure api-version">
          <Input
            value={config.azureApiVersion}
            onChange={(e) => onChange({ azureApiVersion: e.target.value })}
          />
        </Field>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <Field label="Temperature">
          <Input
            type="number"
            step="0.1"
            min={0}
            max={2}
            value={config.temperature}
            onChange={(e) =>
              onChange({ temperature: Number(e.target.value) || 0 })
            }
          />
        </Field>
        <Field label="Max Tokens">
          <Input
            type="number"
            min={1}
            value={config.maxTokens}
            onChange={(e) =>
              onChange({ maxTokens: Number(e.target.value) || 1 })
            }
          />
        </Field>
      </div>

      <Field label="Top P">
        <Input
          type="number"
          step="0.1"
          min={0}
          max={1}
          value={config.topP}
          onChange={(e) => onChange({ topP: Number(e.target.value) || 0 })}
        />
      </Field>

      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <Label htmlFor="stream">流式输出</Label>
          <p className="text-[11px] text-slate-400">
            {config.stream ? "开启 SSE / 增量显示" : "关闭后整段返回"}
          </p>
        </div>
        <Switch
          id="stream"
          checked={config.stream}
          onCheckedChange={(v) => onChange({ stream: v })}
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <Label htmlFor="vision-isolate">识图独立轮次</Label>
          <p className="text-[11px] leading-snug text-slate-400">
            发图时请求只带本轮（推荐；避免中转丢图）
          </p>
        </div>
        <Switch
          id="vision-isolate"
          checked={config.visionIsolateTurn !== false}
          onCheckedChange={(v) => onChange({ visionIsolateTurn: v })}
        />
      </div>

      <Field label="System Prompt">
        <Textarea
          rows={4}
          value={config.systemPrompt}
          onChange={(e) => onChange({ systemPrompt: e.target.value })}
        />
      </Field>

      <div className="flex flex-wrap gap-2 pt-1">
        <GlassSpecularButton type="button" onClick={onSave}>
          保存配置
        </GlassSpecularButton>
        <GlassSpecularButton
          type="button"
          onClick={onTest}
          disabled={testing}
          tintOpacity={0.55}
          baseColor="#0f766e"
        >
          {testing ? "测试中…" : "测试连接"}
        </GlassSpecularButton>
        <GlassSpecularButton
          type="button"
          onClick={onReset}
          tintOpacity={0.28}
          textColor="#475569"
        >
          清空
        </GlassSpecularButton>
      </div>
      {savedHint ? (
        <p className="text-xs text-emerald-700">{savedHint}</p>
      ) : null}
      {testHint ? (
        <p
          className={`text-xs ${
            testHint.startsWith("测试成功")
              ? "text-emerald-700"
              : "text-rose-700"
          }`}
        >
          {testHint}
        </p>
      ) : null}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
