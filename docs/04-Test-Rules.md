# Test Rules — AI Chat Tester

## TR-01 配置默认值

- **条件：** 首次打开或清空配置
- **Expected：** URL=`https://api.openai.com/v1/chat/completions`，Model=`gpt-4.1`，Temperature=`0.7`，Max Tokens=`2048`，Top P=`1`，Stream=开，System=`You are a helpful assistant.`

## TR-02 配置持久化

- **条件：** 修改配置后点击「保存配置」，刷新页面
- **Expected：** 非 SK 字段从 localStorage 恢复；记住 SK=关时 SK 不在 localStorage

## TR-03 记住 SK

- **条件：** 勾选「记住 SK」并保存
- **Expected：** SK 写入 localStorage；取消勾选后仅 sessionStorage

## TR-04 消息组装

- **条件：** 有 System Prompt 与历史消息时发送
- **Expected：** Body `messages` 为 `[system, ...history, newUser]`；请求日志 Body 与之一致

## TR-05 错误映射

- **条件：** 响应状态 401 / 404 / 429 / 500 或网络失败
- **Expected：** 分别提示「API Key 错误」「URL 错误」「请求过快」「服务器异常」「连接失败」

## TR-06 清空聊天

- **条件：** 已有多条消息，点击「清空聊天」
- **Expected：** 仅清空 messages，配置与请求日志保留策略按实现（配置保留）

## TR-07 复制回复

- **条件：** 点击 Assistant 消息「复制」
- **Expected：** 剪贴板为该条纯文本内容

## TR-08 Stream 解析

- **条件：** Stream=开，SSE 多 chunk
- **Expected：** assistant 内容增量拼接；最终与完整文本一致

## TR-09 停止生成

- **条件：** 流式进行中点击「停止」
- **Expected：** 请求 abort；已生成内容保留在消息列表

## TR-10 重新生成

- **条件：** 最后一条为 assistant，点击「重新生成」
- **Expected：** 移除末条 assistant，以最后一条 user 再请求

## TR-11 请求日志

- **条件：** 任意一次发送完成（成功或失败）
- **Expected：** 侧边日志含 Method、URL、脱敏 Headers、Body、Status、Latency；成功时可含 usage

## TR-12 Body 模板

- **条件：** 开启 Body 模板并编辑 JSON
- **Expected：** 发送时以模板为底，注入/替换 `messages`，并同步 model 等绑定字段

## TR-13 Enter 发送

- **条件：** 输入框 Enter（无 Shift）
- **Expected：** 触发发送；Shift+Enter 仅换行

## TR-15 服务商预设

- **条件：** 选择「DeepSeek」预设
- **Expected：** apiType=openai_chat，URL 含 `api.deepseek.com`，Model 为 deepseek 默认模型

## TR-16 Anthropic 请求形态

- **条件：** apiType=anthropic_messages，含 system 与多轮消息
- **Expected：** Header 含 `x-api-key` 与 `anthropic-version`；Body 的 `system` 独立；`messages` 不含 system

## TR-17 Gemini 请求形态

- **条件：** apiType=gemini
- **Expected：** URL 含 model 与 generateContent/streamGenerateContent；contents 中 assistant 映射为 `model` 角色

## TR-19 多对话持久化

- **条件：** 创建对话 A 发消息后刷新页面
- **Expected：** 对话列表仍在，选中 A 后 messages 与刷新前一致

## TR-20 自动标题

- **条件：** 新对话首条用户消息为「帮我写一份周报」
- **Expected：** 标题由该消息摘要生成（非「新对话」占位）

## TR-22 对话级 API 配置

- **条件：** 对话 A 用 DeepSeek，对话 B 用 Anthropic，来回切换
- **Expected：** 配置面板与发送请求分别使用各自 apiUrl/model/apiType；互不影响

## TR-23 产品更名

- **条件：** 打开应用
- **Expected：** 侧栏/标题显示「自定义对话模型」，不再显示 AI Chat Tester

## TR-24 多模态附件组装

- **条件：** 用户消息带 1 张图片 data URL
- **Expected：** OpenAI Chat Body 的 messages[].content 为含 `text` + `image_url` 的数组

## TR-28 图片 MIME 规范化

- **条件：** 文件无 `file.type`（或为 `image/jpg`），扩展名为 `.jpg` / `.png`
- **Expected：** Anthropic content 的 `source.media_type` 为 `image/jpeg` / `image/png`；data URL 前缀与之一致；不再使用 `application/octet-stream`

## TR-29 识图独立轮次

- **条件：** `visionIsolateTurn=true`，历史有多轮文字后用户发图
- **Expected：** 实际请求 messages 仅含 system（若有）+ 当前带图的 user；UI 仍显示完整对话

## TR-30 通用文生图（OpenAI 兼容）

- **条件：** 多媒体方言 `openai`，base=`https://api.openai.com`，调用文生图
- **Expected：** `POST .../v1/images/generations`，Body 含 `model`/`prompt`；成功解析 `data[].url` 或 `b64_json`

## TR-31 智谱文生图异步

- **条件：** 方言 `zhipu`，异步文生图
- **Expected：** `POST .../paas/v4/async/images/generations` 得 id；轮询 `GET .../paas/v4/async-result/{id}` 至 SUCCESS 得到图片 URL

## TR-32 通用 TTS

- **条件：** 方言 `openai`，TTS
- **Expected：** `POST .../v1/audio/speech`，响应为音频二进制可播放

## TR-33 音色复刻（智谱）

- **条件：** 方言 `zhipu`，上传示例音频后复刻
- **Expected：** 先 `POST .../paas/v4/files` 得 `file_id`，再 `POST .../paas/v4/voice/clone`

## TR-34 异步对话补全（智谱）

- **条件：** 方言 `zhipu`，异步对话
- **Expected：** `POST .../paas/v4/async/chat/completions` 后轮询结果，最终取出 assistant 文本

## TR-35 硅基流动文生图

- **条件：** 方言 `siliconflow`，文生图
- **Expected：** `POST .../v1/images/generations`，Body 含 `image_size`（非仅 `size`）；成功解析 `images[].url` 或 `data[].url`

## TR-36 硅基流动 TTS

- **条件：** 方言 `siliconflow`，TTS；voice 形如 `FunAudioLLM/CosyVoice2-0.5B:alex`
- **Expected：** `POST .../v1/audio/speech`；可选 Body `gain`；响应为音频二进制

## TR-37 硅基流动视频

- **条件：** 方言 `siliconflow`，文生视频
- **Expected：** `POST .../v1/video/submit` 得 `requestId`；轮询 `POST .../v1/video/status` 至 Succeed，解析 `results.videos[].url`

## TR-25 SpecularButton 主按钮

- **条件：** 打开配置面板，查看「保存配置 / 测试连接 / 清空」
- **Expected：** 为 SpecularButton（边缘高光可随指针变化）；点击行为与原先一致

## TR-26 SpotlightCard

- **条件：** 桌面宽屏查看四栏与请求日志卡片，鼠标移入
- **Expected：** 卡片为 SpotlightCard；出现跟随鼠标的 spotlight 光斑

## TR-27 TargetCursor

- **条件：** 桌面非触控，移入带 `cursor-target` 的按钮/列表项
- **Expected：** 默认系统光标隐藏；目标角括号锁定；移动端不挂载自定义光标
