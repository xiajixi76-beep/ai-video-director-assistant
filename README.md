# AI视频导演助手

微信小程序 + Express API。用户输入一句视频创意，生成视频风格、分镜脚本、运镜设计、AI 视频 Prompt 和配乐建议。

## 目录结构

```text
ai-video-director-assistant/
  client/                 Taro React TypeScript 小程序
    config/               Taro 构建配置
    src/
      components/         通用 UI 组件
      pages/
        index/            首页输入框
        result/           结果页
        history/          历史记录页
        settings/         用户本机模型设置页
      api.ts              小程序 API client
      types.ts            前端类型
  server/                 Node.js Express API
    src/
      routes/             HTTP 路由
      services/           多模型 LLM/Supabase 服务
      types/              后端类型
  supabase/schema.sql     数据库表结构
```

## 页面结构

- 首页：创意输入、模型接入入口、生成按钮、加载状态。
- 模型设置页：启用/关闭用户自定义 API，填写 provider、API Key、model、Base URL、JSON Mode。
- 结果页：创意、视频风格、分镜脚本、运镜设计、AI 视频 Prompt、配乐建议。
- 历史记录页：按创建时间倒序展示最近 50 条方案，点击进入详情。

## API 设计

- `GET /health`：健康检查。
- `POST /api/generate`：生成并保存导演方案。
  - header：`x-client-id`，由小程序本地生成并保存
  - body：`{ "idea": "一句视频创意", "llmSettings": { "enabled": true, "provider": "deepseek", "apiKey": "...", "model": "deepseek-chat", "jsonMode": true } }`
  - `llmSettings` 可选；不传时使用后端默认模型配置
  - response：`DirectorResult`
- `GET /api/history`：按 `x-client-id` 获取最近 50 条历史记录。
- `GET /api/history/:id`：按 `x-client-id` 获取单条历史详情。

## 大模型配置

后端通过 OpenAI SDK 调用 OpenAI-compatible Chat Completions API，支持 OpenAI 与多种国产大模型。

| LLM_PROVIDER | 默认模型 | 默认接口 |
| --- | --- | --- |
| openai | gpt-4o-mini | OpenAI 默认接口 |
| deepseek | deepseek-chat | DeepSeek |
| qwen | qwen-plus | 阿里云百炼 OpenAI 兼容模式 |
| moonshot | moonshot-v1-8k | Moonshot |
| zhipu | glm-4-flash | 智谱开放平台 OpenAI 兼容接口 |
| baichuan | Baichuan4 | 百川智能 |
| yi | yi-lightning | 零一万物 |
| custom | 需配置 LLM_MODEL | 需配置 LLM_BASE_URL |

常用环境变量：

```bash
# 本地演示可设为 true，使用 mock AI 和内存历史，不依赖 Supabase/大模型 Key
DEMO_MODE=false
# 调试数据库时可设为 true，使用 mock AI 但保存到真实 Supabase
LLM_MOCK=false
LLM_PROVIDER=deepseek
LLM_API_KEY=你的模型 API Key
LLM_MODEL=deepseek-chat
LLM_JSON_MODE=true
GENERATE_RATE_LIMIT_PER_HOUR=20
# 若模型接口不支持 response_format，将 LLM_JSON_MODE 设为 false
# LLM_BASE_URL 只在 custom 或覆盖默认接口时需要
```

## 用户自定义模型 API

小程序首页的“模型接入”卡片会进入模型设置页。用户启用自定义 API 后，API Key 只保存在本机微信 storage 的 `directorLlmSettings` 中；点击生成时才随本次请求发送到后端调用模型。后端只保存生成出来的导演方案，不会把 `apiKey`、`baseURL`、`model` 或 `llmSettings` 写入 Supabase、历史记录或结果页。

生产环境中，自定义 `baseURL` 必须使用 HTTPS，并且不能指向 localhost 或私网地址。

## 数据库设计

表：`director_plans`

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid | 主键 |
| client_id | text | 小程序本地客户端标识 |
| idea | text | 用户创意 |
| style | text | 视频风格 |
| storyboard | jsonb | 分镜脚本 |
| camera_design | jsonb | 运镜设计 |
| video_prompt | text | AI 视频 Prompt |
| music_suggestion | text | 配乐建议 |
| created_at | timestamptz | 创建时间 |

## 完整开发步骤

1. 创建 Supabase 项目，在 SQL Editor 执行 `supabase/schema.sql`。
2. 复制 `server/.env.example` 为 `server/.env`，填入 大模型、Supabase 与允许访问 API 的 `CORS_ORIGINS`。
3. 执行 `npm run install:all` 安装前后端依赖。
4. 执行 `npm run dev:server` 启动 Express API。
5. 执行 `npm run dev:client` 构建微信小程序。
6. 使用微信开发者工具导入 `client/dist` 目录预览。
7. 真机或线上环境设置 `TARO_APP_API_BASE_URL=https://你的后端域名/api`，并配置小程序 request 合法域名。

## 运行命令

```bash
npm run install:all
npm run dev:server
npm run dev:client
```
