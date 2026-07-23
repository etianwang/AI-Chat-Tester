# Task Breakdown — AI Chat Tester

## TASK-01 文档与脚手架

- [x] PRD / Test Rules / Audit Log 已落地
- [x] Vite + React + TS + Tailwind + shadcn/ui + Vitest 可启动
- [x] 中文三栏壳布局（配置 | 聊天 | 调试）可见

## TASK-02 配置与存储

- [x] 配置面板字段齐全且有默认值
- [x] 保存配置写入 LocalStorage；刷新恢复
- [x] 「记住 SK」勾选 → localStorage，否则 sessionStorage
- [x] 清空配置恢复默认（不含聊天）

## TASK-03 Adapter 与非流式发送

- [x] `ChatAdapter` 接口存在；`ChatCompletionsAdapter` 实现
- [x] 非流式 POST `/v1/chat/completions`，组装 system + history
- [x] 401/404/429/500/网络错误中文提示

## TASK-04 聊天 UI

- [x] 连续对话 push user / assistant
- [x] Markdown（GFM + 代码高亮）
- [x] 消息时间戳、清空聊天、复制回复

## TASK-05 Stream / 停止 / 重新生成

- [x] Stream 开关控制 SSE 增量输出
- [x] 停止按钮 Abort，保留已生成内容
- [x] 重新生成去掉末条 assistant 后重发

## TASK-06 侧边调试面板

- [x] 请求日志：Method/URL/Headers（脱敏）/Body/Response/Latency/Status
- [x] Token 统计（prompt / completion / total）
- [x] 自定义 Headers
- [x] Body 模板开关与 JSON 编辑

## TASK-10 品牌更名与多模态附件

- [x] 产品名改为「自定义对话模型」（UI / title / logo 文案）
- [x] Composer 支持上传图片、文件、视频；发送前可预览/移除
- [x] 消息携带 attachments，按协议写入多模态 content（OpenAI / Anthropic / Gemini）
- [x] 聊天区展示附件缩略图；复制仍以文本为主
- [x] Vitest：附件组装为 API content parts
- [x] 图片 MIME / dataURL 规范化（修复识图失败：octet-stream、image/jpg）

## TASK-11 React Bits 视觉组件

- [x] 安装 `ogl`、`gsap`；落地 SpecularButton / SpotlightCard / TargetCursor
- [x] 主操作按钮改用 SpecularButton（含应用主题默认 props）
- [x] 栏位/日志卡片等用 SpotlightCard（适配磨砂浅色主题）
- [x] App 挂载 TargetCursor；可交互元素加 `cursor-target`
- [x] `npm run build` 通过；桌面端可见光标与按钮高光

## TASK-12 通用多媒体工具（图 / 声 / 异步）

- [x] Media 方言：`openai`（默认兼容）+ `zhipu`（异步/复刻等扩展）
- [x] 多媒体预设：OpenAI / 自定义兼容 / 智谱 / SiliconFlow 等
- [x] 文生图：同步 `images/generations`；智谱可选手动异步 + 轮询
- [x] TTS：`audio/speech`，播放与下载
- [x] 音色复刻：有能力的方言（智谱）上传文件 + clone
- [x] 异步对话：有能力的方言提交 + `async-result` 轮询，结果可写入当前会话
- [x] 「多媒体」面板 UI + 请求日志；Vitest URL/Body/轮询

## TASK-13 硅基流动方言（图 / 视频 / TTS）

- [x] 方言 `siliconflow`；预设切换默认模型与能力
- [x] 文生图：`image_size` + 负向/步数/guidance/batch；解析 `images[].url`
- [x] TTS：`Model:voice` 系统音色；可选自定义音色上传；`gain`
- [x] 视频：`POST /v1/video/submit` + 轮询 `/v1/video/status`；展示 `<video>`
- [x] Vitest TR-35~37；面板 Video Tab
