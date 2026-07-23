# Agent Audit Log

## 2026-07-23 — 开工

- **Intent：** 按计划实现 AI Chat Tester（中文 UI，聊天为主，侧边调试；跳过导入导出）
- **Planned tasks：** TASK-01～TASK-07（文档 → 脚手架 → 配置存储 → Adapter → 聊天 UI → Stream → DebugPanel → 测试）
- **Status：** started

## 2026-07-23 — TASK-01 文档与脚手架

- **Intent：** 落地文档并搭建 Vite/React/TS/Tailwind 脚手架与中文三栏壳
- **Changed：** `docs/*`；`package.json`、Vite/TS 配置；`App` 三栏布局 + 移动端抽屉
- **Tests：** —
- **Acceptance：** 文档齐全，`npm run build` 可通过
- **Next：** 配置存储与面板字段

## 2026-07-23 — TASK-02～07 功能实现

- **Intent：** 完成配置持久化、Chat Completions Adapter、聊天 UI、Stream/停止/重生成、侧边调试、测试连接与 Vitest
- **Changed：** `src/lib/*`、`src/adapters/*`、`src/hooks/*`、`src/components/*`、`src/lib/__tests__/core.test.ts`
- **Tests：** `npm test` — 12 passed（覆盖 TR-01～05、08、11、12 及 sendChat mock）
- **Acceptance：** TASK-01～07 checkbox 全部勾选；build + test 通过
- **Next：** 可选后续：Responses API Adapter、导入导出

## 2026-07-23 — 范围确认：放弃代理

- **Intent：** 用户提出多协议代理需求后，因纯前端无法实现，决定放弃
- **Changed：** `docs/01-PRD.md` 将代理明确列入不做范围
- **Tests：** —
- **Acceptance：** 不实现任何代理/隧道相关功能
- **Next：** 维持当前聊天调试能力

## 2026-07-23 — TASK-08 开工：扩展接口类型

- **Intent：** 增加主流与国内常用接口协议/服务商预设（非代理）
- **Planned：** openai chat/responses、anthropic、gemini、azure、ollama + DeepSeek/Qwen/GLM/Kimi/豆包等预设
- **Status：** started

## 2026-07-23 — TASK-08 完成：扩展接口类型

- **Intent：** 增加主流与国内常用协议/服务商
- **Changed：** `src/adapters/*`（6 种协议 + presets）、`ConfigPanel` 服务商预设、`client` NDJSON/SSE、storage 兼容旧类型
- **Tests：** `npm test` 17 passed（含 TR-15～18）
- **Acceptance：** TASK-08 checkbox 全部完成
- **Next：** 按需继续补更多厂商预设

## 2026-07-23 — TASK-09 开工：多对话会话

- **Intent：** 类 ChatGPT/Gemini 的多对话列表、自动标题、本地持久化续聊
- **Planned：** Conversation 存储 + 侧栏 UI + 与 useChat 同步
- **Status：** started

## 2026-07-23 — TASK-09 完成：多对话会话

- **Intent：** 多对话、自动标题、刷新续聊
- **Changed：** `lib/conversations.ts`、`useConversations`、`ConversationSidebar`、`App` 四栏布局、`useChat` 受控 messages
- **Tests：** conversations.test + core — 32 passed
- **Acceptance：** TASK-09 全部勾选
- **Next：** 可选：手动重命名标题、导出单会话

## 2026-07-23 — 对话级 API 配置

- **Intent：** 每个对话绑定独立 API（URL/Key/Model/协议）
- **Changed：** Conversation.config、useConversations 读写、侧栏展示摘要、Config 提示
- **Tests：** conversations 独立配置用例通过
- **Acceptance：** 切换对话恢复对应 API；新对话继承当前配置副本
- **Next：** —

## 2026-07-23 — 补充自定义 Anthropic 预设

- **Intent：** 支持自建 / 中转 Anthropic Messages 端点
- **Changed：** `presets.ts` 增加「自定义 Anthropic Compatible」
- **Tests：** 预设 apply 断言
- **Acceptance：** 可选该预设，协议为 anthropic_messages，URL 可手改
- **Next：** —

## 2026-07-23 — TASK-10 开工：更名 + 多模态附件

- **Intent：** 改名「自定义对话模型」；支持图片/文件/视频上传并随 API 发送
- **Planned：** 文案替换、Attachment 模型、Composer 上传、各 Adapter content parts
- **Status：** started

## 2026-07-23 — TASK-10 完成

- **Intent：** 更名 + 多模态附件发送
- **Changed：** 品牌文案；`multimodal.ts`；Composer 上传；各 Adapter content parts；日志脱敏 base64
- **Tests：** 34 passed
- **Acceptance：** TASK-10 勾选完成
- **Next：** —

## 2026-07-23 — 全页磨砂玻璃

- **Intent：** 整页 frosted glass（背景渐变 + 栏/气泡/输入/抽屉）
- **Changed：** `index.css` glass 工具类；App/侧栏/聊天/配置/调试/Composer；修复 DebugPanel JSX；按钮半透明
- **Tests：** `npm run build` 通过
- **Acceptance：** 主布局与面板为半透明 blur，可见彩色背景
- **Next：** —

## 2026-07-23 — TASK-11 开工：React Bits 按钮/卡片/光标

- **Intent：** SpecularButton + SpotlightCard + TargetCursor 接入现有磨砂 UI
- **Planned：** 依赖 ogl/gsap；组件 TypeScript 化；主按钮/卡片/cursor-target；主题适配 CSS
- **Status：** started

## 2026-07-23 — TASK-11 完成：React Bits 视觉组件

- **Intent：** 按钮/卡片/鼠标换成 React Bits 效果
- **Changed：** `ogl`/`gsap`；`react-bits/*`；`GlassSpecularButton`；App/侧栏/配置/聊天/调试/Composer 接入；Spotlight 浅色玻璃 CSS
- **Tests：** build 通过；vitest 34 passed
- **Acceptance：** TASK-11 / TR-25~27
- **Next：** —

## 2026-07-23 — 修复 TargetCursor 双光标 / 反色角标

- **Intent：** 截图中系统箭头/手型与自定义光标叠层；浅色底 difference 成黑角标
- **Changed：** `html.target-cursor-on * { cursor:none !important }`；去掉 mix-blend-mode；青绿实色角标；SpecularButton 不再强制 pointer
- **Tests：** 样式修复，手动刷新验证
- **Acceptance：** 仅见自定义光标；开关等目标锁定为青绿 L 角
- **Next：** —

## 2026-07-23 — 修复侧栏/Token/下拉文字裁切

- **Intent：** Token 左裁切、会话卡右侧裁切、预设 select 与箭头重叠
- **Changed：** 加宽栏位；ScrollArea min-w-0；会话卡 padding/line-clamp；select 自定义箭头与 pr；预设短文案；configSummary 可读标签
- **Tests：** build + vitest
- **Acceptance：** 文字可读、下拉不重叠
- **Next：** —


## 2026-07-23 — 字体：Plus Jakarta Sans + Noto Sans SC

- **Intent：** 替换系统默认字体，中英更好看
- **Changed：** Google Fonts；index.css / theme；代码用 JetBrains Mono
- **Tests：** 样式接入
- **Acceptance：** UI 使用新字体栈
- **Next：** —

## 2026-07-23 — 字体改为极客风

- **Intent：** Space Grotesk + IBM Plex Mono
- **Changed：** Google Fonts 链接；index.css；品牌副标题 mono
- **Acceptance：** 刷新可见
- **Next：** —

## 2026-07-23 — 聊天气泡加大内边距

- **Intent：** 助手回复文字贴边被挡
- **Changed：** ChatPanel 气泡 px-5；消息区 padding；markdown 表格/代码块 padding
- **Acceptance：** 文字离侧边更远、不被圆角裁切
- **Next：** —

## 2026-07-23 — Composer 流式输出开关

- **Intent：** 聊天区可见的流式开关
- **Changed：** Composer 开关绑定 config.stream；ConfigPanel 文案改为「流式输出」
- **Acceptance：** 开/关影响 SSE；与配置面板同步
- **Next：** —

## 2026-07-23 — 请求日志 Body 遮挡/贴边

- **Intent：** Body 文字被挡、贴边
- **Changed：** Block pre 加大 padding；SpecularButton FX 不再溢出盖住下方；日志栏 stacking
- **Acceptance：** Headers/Body/Response 可读、无圆形遮罩
- **Next：** —

## 2026-07-23 — 修复图片无法识别

- **Intent：** 上传图片后模型不识图
- **Planned：** 规范化 MIME/dataURL；Anthropic media_type；图文顺序；Vitest
- **Status：** started

## 2026-07-23 — 修复图片无法识别（完成）

- **Intent：** 上传图片后模型不识图
- **Changed：** multimodal MIME/dataURL 规范化；Anthropic 图在前 + media_type；OpenAI detail=high；拒 SVG；TR-28 测试
- **Tests：** 36 passed；build 通过
- **Acceptance：** TR-28；jpg/空 type 可正确组装
- **Next：** —

## 2026-07-23 — 识图仍失败：压缩图片 + 独立识图轮次

- **Intent：** Body 已含 image/png base64，模型仍称未见图（大图/多轮网关丢弃）
- **Planned：** 上传压缩；含图时默认只发本轮+system；配置开关
- **Status：** started

## 2026-07-23 — 识图仍失败：压缩 + 独立轮次（完成）

- **Intent：** Body 已有正确 Anthropic image，模型仍未见；大图/多轮中转丢弃
- **Changed：** compressImageForVision；visionIsolateTurn 默认开；Config 开关；TR-29
- **Tests：** 37 passed；build 通过
- **Acceptance：** 发图请求更小且默认同轮独立
- **Next：** 若仍失败则确认中转/模型是否支持 vision

## 2026-07-23 — TASK-12 开工：通用多媒体（非智谱独占）

- **Intent：** 市面通用图/声能力；OpenAI 兼容为主，智谱异步/复刻为方言扩展
- **Planned：** media 方言+预设；images/speech；zhipu async/clone；多媒体面板；TR-30~34
- **Status：** started

## 2026-07-23 — TASK-12 完成：通用多媒体工具

- **Intent：** 市面通用图/声；OpenAI 兼容为主，智谱异步/复刻为方言
- **Changed：** src/media/*；MediaToolsPanel；App 聊天/多媒体 Tab；TR-30~34；预设 OpenAI/兼容/智谱/硅基/OR/Groq
- **Tests：** 43 passed；build 通过
- **Acceptance：** TASK-12 勾选
- **Next：** 可按厂商继续加方言（如可灵/即梦等）

## 2026-07-23 — TASK-13 开工：硅基流动图/视频/TTS

- **Intent：** 按硅基官方文档对齐 images（image_size）、video（submit/status）、TTS（Model:voice）
- **Planned：** dialect siliconflow；client 图/声/视频；UI Video Tab；TR-35~37
- **Status：** started

## 2026-07-23 — TASK-13 完成：硅基流动方言

- **Intent：** 对齐硅基 images / video / TTS 文档
- **Changed：** dialect `siliconflow`；client 图（image_size+images[]）、TTS（Model:voice+gain+音色上传）、视频 submit/status；MediaToolsPanel Video Tab；TR-35~37
- **Tests：** 51 passed；build 通过
- **Acceptance：** TASK-13 勾选
- **Next：** 其他厂商方言按需扩展
