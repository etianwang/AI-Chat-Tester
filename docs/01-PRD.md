# PRD：通用 AI API 调试聊天工具（Web）

## 一、项目简介

**项目名称：** 自定义对话模型

**项目目标：** 开发一个纯前端 Web 页面，用于快速测试各种 OpenAI Compatible API。用户可自由填写 API Key、API URL、Model、请求类型、System Prompt、Temperature 等参数，无需修改代码即可切换不同大模型供应商。

## 二、目标用户

- AI 开发者
- Prompt 工程师
- 后端开发
- 模型测试人员
- API 供应商测试

## 三、本轮范围裁剪

### 做

- OpenAI Compatible Chat Completions（及多协议 Adapter）
- 服务商预设：国内常用（DeepSeek / 通义 / 智谱 / Kimi / 豆包等）与国际主流（OpenRouter / Groq / Claude / Gemini 等）
- 协议类型：OpenAI Chat、OpenAI Responses、Anthropic Messages、Gemini、Azure OpenAI、Ollama
- API 配置、System Prompt、连续对话、Markdown、Stream、停止、重新生成、复制、清空
- LocalStorage 持久化（SK 可选「记住」）
- 侧边调试：请求日志（Request / Headers / Body / Response / Latency / Status）、Token 统计、自定义 Headers、消息时间戳
- Body 高级模板（可编辑 JSON，发送时注入 `messages`）
- 中文 UI；聊天为主，配置与调试在两侧

### 不做（本轮）

- 导入 / 导出聊天
- Responses API 真实实现
- Gemini / Claude / DeepSeek / Qwen / OpenRouter / Azure 真实 Adapter（仅留接口）
- 代理功能（SS / SSR / HTTP(S) / VLESS / VMess / REALITY / Trojan / Hysteria2 / sing-box 等）：浏览器纯前端无法实现，已明确放弃；如需走代理请在系统或外部客户端配置

## 四、核心功能摘要

| 模块 | 说明 |
|------|------|
| API 配置 | URL、Key、Model、接口类型、Temperature、Max Tokens、Top P、Stream |
| System Prompt | 发送时自动加入 `role: system` |
| 聊天 | 连续对话维护 `messages[]`；Markdown 渲染 |
| 发送 | 点击或 Enter；Shift+Enter 换行 |
| 停止 | AbortController |
| 重新生成 | 重发最后一条 User |
| 复制 | 每条 Assistant 可复制 |
| 请求日志 | 侧边展示完整发出形态，便于 Debug |
| Headers / Body 模板 | 高级调试 |

## 五、技术方案

- 前端：React + TypeScript + Vite
- UI：Tailwind CSS + shadcn/ui
- Markdown：react-markdown + remark-gfm + rehype-highlight
- 请求：fetch + ReadableStream（SSE）
- 状态：React Hooks

## 六、默认值

| 字段 | 默认值 |
|------|--------|
| API URL | `https://api.openai.com/v1/chat/completions` |
| Model | `gpt-4.1` |
| 接口类型 | Chat Completions |
| Temperature | `0.7` |
| Max Tokens | `2048` |
| Top P | `1` |
| Stream | 开 |
| System | `You are a helpful assistant.` |
| 记住 SK | 关（sessionStorage） |
