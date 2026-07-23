import { useMemo, useState, type ReactNode } from "react";
import { GlassSpecularButton } from "@/components/react-bits/GlassSpecularButton";
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  asyncChatCompletion,
  cloneVoice,
  generateImage,
  generateVideo,
  synthesizeSpeech,
} from "@/media/client";
import {
  MEDIA_PRESET_GROUPS,
  MEDIA_PRESETS,
  applyMediaPreset,
  getMediaPreset,
} from "@/media/presets";
import { loadMediaConfig, saveMediaConfig } from "@/media/storage";
import type { MediaConfig } from "@/media/types";
import type { RequestLogEntry } from "@/types";

type TabId = "image" | "video" | "tts" | "clone" | "asyncChat";

interface MediaToolsPanelProps {
  chatApiKey?: string;
  chatModel?: string;
  onLog: (entry: RequestLogEntry) => void;
  onAsyncChatResult?: (text: string) => void;
}

export function MediaToolsPanel({
  chatApiKey,
  chatModel,
  onLog,
  onAsyncChatResult,
}: MediaToolsPanelProps) {
  const [config, setConfig] = useState<MediaConfig>(() =>
    loadMediaConfig(chatApiKey),
  );
  const [presetId, setPresetId] = useState(
    () => (loadMediaConfig(chatApiKey).dialect === "siliconflow" ? "siliconflow" : "openai"),
  );
  const [tab, setTab] = useState<TabId>("image");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");

  const [prompt, setPrompt] = useState("一只在窗台上晒太阳的橘猫，电影感光影");
  const [imageUrls, setImageUrls] = useState<string[]>([]);

  const [videoPrompt, setVideoPrompt] = useState(
    "电影感：海浪拍打礁石，金色暮光，镜头缓缓推进",
  );
  const [videoUrls, setVideoUrls] = useState<string[]>([]);

  const [ttsText, setTtsText] = useState("你好，这是一段通用文本转语音测试。");
  const [audioUrl, setAudioUrl] = useState("");

  const [cloneName, setCloneName] = useState(`voice_${Date.now()}`);
  const [cloneInput, setCloneInput] = useState("欢迎使用音色复刻，这是试听文本。");
  const [cloneFile, setCloneFile] = useState<File | null>(null);
  const [clonedVoice, setClonedVoice] = useState("");

  const [asyncPrompt, setAsyncPrompt] = useState("用三句话介绍递归。");
  const [asyncOut, setAsyncOut] = useState("");

  const caps = useMemo(() => {
    const p = getMediaPreset(presetId);
    if (p) return p.capabilities;
    return {
      imageSync: true,
      imageAsync: config.dialect === "zhipu",
      tts: true,
      voiceClone: config.dialect === "zhipu" || config.dialect === "siliconflow",
      asyncChat: config.dialect === "zhipu",
      video: config.dialect === "siliconflow",
    };
  }, [presetId, config.dialect]);

  function patch(p: Partial<MediaConfig>) {
    setConfig((c) => {
      const next = { ...c, ...p };
      saveMediaConfig(next);
      return next;
    });
  }

  function handlePreset(id: string) {
    setPresetId(id);
    const applied = applyMediaPreset(id);
    if (applied) patch(applied);
  }

  async function run<T>(fn: () => Promise<T>) {
    setBusy(true);
    setError("");
    setHint("");
    try {
      return await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "请求失败");
      return null;
    } finally {
      setBusy(false);
    }
  }

  const isSf = config.dialect === "siliconflow";

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-auto p-3 text-sm">
      <div>
        <h2 className="text-sm font-semibold tracking-wide text-slate-800">
          多媒体工具
        </h2>
        <p className="mt-1 text-[11px] leading-snug text-slate-500">
          通用图 / 声 / 视频调试：OpenAI 兼容、智谱扩展、硅基流动（image_size / video / Model:voice）。
        </p>
      </div>

      <SpotlightCard className="card-spotlight--inset space-y-2.5 !rounded-xl p-3">
        <Field label="服务商预设">
          <select
            className="glass-input flex h-9 w-full min-w-0 rounded-md border px-2.5 pr-8 text-xs"
            value={presetId}
            onChange={(e) => handlePreset(e.target.value)}
          >
            {MEDIA_PRESET_GROUPS.map((g) => (
              <optgroup key={g.id} label={g.label}>
                {MEDIA_PRESETS.filter((p) => p.group === g.id).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
        <Field label="方言">
          <select
            className="glass-input flex h-9 w-full rounded-md border px-2.5 pr-8 text-xs"
            value={config.dialect}
            onChange={(e) =>
              patch({ dialect: e.target.value as MediaConfig["dialect"] })
            }
          >
            <option value="openai">openai（/v1/images · /v1/audio）</option>
            <option value="zhipu">zhipu（/paas/v4 · 异步/复刻）</option>
            <option value="siliconflow">siliconflow（image_size · video · TTS）</option>
          </select>
        </Field>
        <Field label="Base URL">
          <Input
            value={config.baseUrl}
            onChange={(e) => patch({ baseUrl: e.target.value })}
            placeholder="https://api.openai.com"
          />
        </Field>
        <Field label="API Key">
          <Input
            type="password"
            value={config.apiKey}
            onChange={(e) => patch({ apiKey: e.target.value })}
            placeholder="可留空则尝试用聊天配置里的 Key"
          />
        </Field>
        <GlassSpecularButton
          type="button"
          size="compact"
          onClick={() => {
            if (chatApiKey) patch({ apiKey: chatApiKey });
            setHint("已从当前对话配置复制 API Key");
          }}
        >
          使用聊天 Key
        </GlassSpecularButton>
      </SpotlightCard>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ["image", "文生图"],
            ["video", "视频"],
            ["tts", "TTS"],
            ["clone", "音色复刻"],
            ["asyncChat", "异步对话"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`cursor-target rounded-lg px-3 py-1.5 text-xs font-medium ${
              tab === id
                ? "bg-teal-700 text-white"
                : "glass-chip text-slate-700"
            }`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "image" ? (
        <SpotlightCard className="card-spotlight--inset space-y-2.5 !rounded-xl p-3">
          <Field label="模型">
            <Input
              value={config.imageModel}
              onChange={(e) => patch({ imageModel: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label={isSf ? "image_size" : "尺寸 size"}>
              <Input
                value={config.imageSize}
                onChange={(e) => patch({ imageSize: e.target.value })}
              />
            </Field>
            {!isSf ? (
              <Field label="质量">
                <Input
                  value={config.imageQuality}
                  onChange={(e) => patch({ imageQuality: e.target.value })}
                />
              </Field>
            ) : (
              <Field label="batch_size">
                <Input
                  type="number"
                  min={1}
                  max={4}
                  value={config.batchSize}
                  onChange={(e) =>
                    patch({ batchSize: Number(e.target.value) || 1 })
                  }
                />
              </Field>
            )}
          </div>
          {isSf ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Field label="步数 steps">
                  <Input
                    type="number"
                    min={1}
                    value={config.imageSteps}
                    onChange={(e) =>
                      patch({ imageSteps: Number(e.target.value) || 20 })
                    }
                  />
                </Field>
                <Field label="guidance">
                  <Input
                    type="number"
                    step="0.1"
                    value={config.guidanceScale}
                    onChange={(e) =>
                      patch({ guidanceScale: Number(e.target.value) || 7.5 })
                    }
                  />
                </Field>
              </div>
              <Field label="负向提示 negative_prompt">
                <Input
                  value={config.negativePrompt}
                  onChange={(e) => patch({ negativePrompt: e.target.value })}
                  placeholder="可选"
                />
              </Field>
              <Field label="参考图 image（图生图，URL / data URL）">
                <Input
                  value={config.refImage}
                  onChange={(e) => patch({ refImage: e.target.value })}
                  placeholder="可选"
                />
              </Field>
            </>
          ) : null}
          {caps.imageAsync ? (
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="img-async">异步生成</Label>
              <Switch
                id="img-async"
                checked={config.imageAsync}
                onCheckedChange={(v) => patch({ imageAsync: v })}
              />
            </div>
          ) : null}
          <Field label="提示词">
            <Textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          </Field>
          <GlassSpecularButton
            type="button"
            disabled={busy || !prompt.trim()}
            onClick={() =>
              void run(async () => {
                const cfg = { ...config, apiKey: config.apiKey || chatApiKey || "" };
                const result = await generateImage(
                  cfg,
                  { prompt: prompt.trim(), async: config.imageAsync },
                  { onLog },
                );
                const urls = [...result.urls];
                if (result.b64Json?.length) {
                  for (const b of result.b64Json) {
                    urls.push(`data:image/png;base64,${b}`);
                  }
                }
                setImageUrls(urls);
                setHint(
                  result.mode === "async"
                    ? `异步完成 task=${result.taskId}`
                    : `同步完成 ${urls.length} 张`,
                );
              })
            }
          >
            {busy ? "生成中…" : "生成图片"}
          </GlassSpecularButton>
          <div className="flex flex-wrap gap-2">
            {imageUrls.map((u) => (
              <a key={u.slice(0, 48)} href={u} target="_blank" rel="noreferrer">
                <img src={u} alt="gen" className="h-28 max-w-[180px] rounded-lg object-cover" />
              </a>
            ))}
          </div>
        </SpotlightCard>
      ) : null}

      {tab === "video" ? (
        <SpotlightCard className="card-spotlight--inset space-y-2.5 !rounded-xl p-3">
          {!caps.video ? (
            <p className="text-xs text-amber-700">
              当前方言不支持视频。请切换「硅基流动」预设（submit + status 轮询）。
            </p>
          ) : (
            <>
              <Field label="视频模型">
                <Input
                  value={config.videoModel}
                  onChange={(e) => patch({ videoModel: e.target.value })}
                  placeholder="Wan-AI/Wan2.2-T2V-A14B"
                />
              </Field>
              <Field label="image_size">
                <select
                  className="glass-input flex h-9 w-full rounded-md border px-2.5 pr-8 text-xs"
                  value={config.videoSize}
                  onChange={(e) => patch({ videoSize: e.target.value })}
                >
                  <option value="1280x720">1280x720</option>
                  <option value="720x1280">720x1280</option>
                  <option value="960x960">960x960</option>
                </select>
              </Field>
              <Field label="参考图（I2V 模型必填）">
                <Input
                  value={config.refImage}
                  onChange={(e) => patch({ refImage: e.target.value })}
                  placeholder="URL 或 data:image/..."
                />
              </Field>
              <Field label="负向提示">
                <Input
                  value={config.negativePrompt}
                  onChange={(e) => patch({ negativePrompt: e.target.value })}
                />
              </Field>
              <Field label="提示词">
                <Textarea
                  rows={4}
                  value={videoPrompt}
                  onChange={(e) => setVideoPrompt(e.target.value)}
                />
              </Field>
              <GlassSpecularButton
                type="button"
                disabled={busy || !videoPrompt.trim()}
                onClick={() =>
                  void run(async () => {
                    const cfg = {
                      ...config,
                      apiKey: config.apiKey || chatApiKey || "",
                    };
                    setHint("已提交，正在轮询视频状态…");
                    const result = await generateVideo(
                      cfg,
                      { prompt: videoPrompt.trim() },
                      { onLog },
                    );
                    setVideoUrls(result.urls);
                    setHint(
                      `视频完成 requestId=${result.requestId} · ${result.urls.length} 条（链接约 10 分钟有效）`,
                    );
                  })
                }
              >
                {busy ? "提交/轮询中…" : "生成视频"}
              </GlassSpecularButton>
              <div className="space-y-2">
                {videoUrls.map((u) => (
                  <video
                    key={u.slice(0, 64)}
                    className="max-h-56 w-full rounded-lg bg-slate-900"
                    controls
                    src={u}
                  />
                ))}
              </div>
            </>
          )}
        </SpotlightCard>
      ) : null}

      {tab === "tts" ? (
        <SpotlightCard className="card-spotlight--inset space-y-2.5 !rounded-xl p-3">
          <Field label="模型">
            <Input
              value={config.ttsModel}
              onChange={(e) => patch({ ttsModel: e.target.value })}
            />
          </Field>
          <Field
            label={
              isSf
                ? "音色 voice（系统：Model:name，如 CosyVoice2:alex）"
                : "音色 voice"
            }
          >
            <Input
              value={config.ttsVoice}
              onChange={(e) => patch({ ttsVoice: e.target.value })}
            />
          </Field>
          {isSf ? (
            <Field label="gain（-10～10，0=默认）">
              <Input
                type="number"
                min={-10}
                max={10}
                step={0.5}
                value={config.ttsGain}
                onChange={(e) => patch({ ttsGain: Number(e.target.value) || 0 })}
              />
            </Field>
          ) : null}
          <Field label="文本">
            <Textarea rows={4} value={ttsText} onChange={(e) => setTtsText(e.target.value)} />
          </Field>
          <GlassSpecularButton
            type="button"
            disabled={busy || !ttsText.trim() || !caps.tts}
            onClick={() =>
              void run(async () => {
                const cfg = { ...config, apiKey: config.apiKey || chatApiKey || "" };
                const result = await synthesizeSpeech(
                  cfg,
                  { input: ttsText.trim() },
                  { onLog },
                );
                if (audioUrl) URL.revokeObjectURL(audioUrl);
                const url = URL.createObjectURL(result.blob);
                setAudioUrl(url);
                setHint(`TTS ${result.rawSize} bytes`);
              })
            }
          >
            {busy ? "合成中…" : "生成语音"}
          </GlassSpecularButton>
          {audioUrl ? (
            <div className="space-y-2">
              <audio className="w-full" controls src={audioUrl} />
              <a
                className="text-xs text-teal-700 underline"
                href={audioUrl}
                download={`tts.${config.ttsFormat === "pcm" ? "wav" : config.ttsFormat}`}
              >
                下载音频
              </a>
            </div>
          ) : null}
        </SpotlightCard>
      ) : null}

      {tab === "clone" ? (
        <SpotlightCard className="card-spotlight--inset space-y-2.5 !rounded-xl p-3">
          {!caps.voiceClone ? (
            <p className="text-xs text-amber-700">
              当前方言不支持音色复刻。请切换「智谱」或「硅基流动」预设。
            </p>
          ) : (
            <>
              <p className="text-[11px] text-slate-500">
                {isSf
                  ? "硅基：上传自定义音色 → 返回 uri，写入 TTS voice。"
                  : "智谱：先上传文件再 clone。"}
              </p>
              <Field label={isSf ? "自定义名称 customName" : "音色名称 voice_name"}>
                <Input value={cloneName} onChange={(e) => setCloneName(e.target.value)} />
              </Field>
              {!isSf ? (
                <Field label="试听文本 input">
                  <Textarea
                    rows={3}
                    value={cloneInput}
                    onChange={(e) => setCloneInput(e.target.value)}
                  />
                </Field>
              ) : (
                <Field label="参考文本 text（可选，与音频一致）">
                  <Textarea
                    rows={2}
                    value={cloneInput}
                    onChange={(e) => setCloneInput(e.target.value)}
                  />
                </Field>
              )}
              <Field label="示例音频">
                <Input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setCloneFile(e.target.files?.[0] ?? null)}
                />
              </Field>
              <GlassSpecularButton
                type="button"
                disabled={busy || !cloneFile || !cloneName.trim()}
                onClick={() =>
                  void run(async () => {
                    const cfg = {
                      ...config,
                      apiKey: config.apiKey || chatApiKey || "",
                    };
                    const result = await cloneVoice(
                      cfg,
                      {
                        voiceName: cloneName.trim(),
                        input: cloneInput.trim() || "试听",
                        file: cloneFile!,
                        text: cloneInput.trim() || undefined,
                      },
                      { onLog },
                    );
                    setClonedVoice(result.voice);
                    patch({ ttsVoice: result.voice });
                    setHint(`成功 voice=${result.voice}，已写入 TTS 音色`);
                  })
                }
              >
                {busy ? "处理中…" : isSf ? "上传自定义音色" : "上传并复刻"}
              </GlassSpecularButton>
              {clonedVoice ? (
                <p className="break-all font-mono text-xs text-teal-800">
                  voice: {clonedVoice}
                </p>
              ) : null}
            </>
          )}
        </SpotlightCard>
      ) : null}

      {tab === "asyncChat" ? (
        <SpotlightCard className="card-spotlight--inset space-y-2.5 !rounded-xl p-3">
          {!caps.asyncChat ? (
            <p className="text-xs text-amber-700">
              当前方言不支持异步对话补全。请切换「智谱」方言。
            </p>
          ) : (
            <>
              <Field label="模型">
                <Input value={chatModel || ""} readOnly className="opacity-80" />
              </Field>
              <p className="text-[11px] text-slate-400">
                使用聊天配置中的 model=
                <span className="font-mono">{chatModel || "(未设置)"}</span>
              </p>
              <Field label="用户消息">
                <Textarea
                  rows={4}
                  value={asyncPrompt}
                  onChange={(e) => setAsyncPrompt(e.target.value)}
                />
              </Field>
              <GlassSpecularButton
                type="button"
                disabled={busy || !asyncPrompt.trim() || !chatModel}
                onClick={() =>
                  void run(async () => {
                    const cfg = {
                      ...config,
                      apiKey: config.apiKey || chatApiKey || "",
                    };
                    const result = await asyncChatCompletion(
                      cfg,
                      {
                        model: chatModel!,
                        messages: [{ role: "user", content: asyncPrompt.trim() }],
                      },
                      { onLog },
                    );
                    setAsyncOut(result.content);
                    setHint(`异步对话完成 task=${result.taskId}`);
                    onAsyncChatResult?.(result.content);
                  })
                }
              >
                {busy ? "轮询中…" : "异步提交并等待"}
              </GlassSpecularButton>
              {asyncOut ? (
                <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-900 px-3 py-2 text-[11px] text-slate-100">
                  {asyncOut}
                </pre>
              ) : null}
            </>
          )}
        </SpotlightCard>
      ) : null}

      {hint ? <p className="text-xs text-emerald-700">{hint}</p> : null}
      {error ? <p className="text-xs text-rose-700">{error}</p> : null}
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
