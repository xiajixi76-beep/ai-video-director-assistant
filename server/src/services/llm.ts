import OpenAI from 'openai'
import { z } from 'zod'
import type { DirectorResult } from '../types/director.js'

export type LlmProvider = 'openai' | 'deepseek' | 'qwen' | 'moonshot' | 'zhipu' | 'baichuan' | 'yi' | 'custom'

export interface LlmRequestSettings {
  provider: LlmProvider
  apiKey: string
  model?: string
  baseURL?: string
  jsonMode?: boolean
}

const providerDefaults: Record<LlmProvider, { baseURL?: string; model: string }> = {
  openai: { model: 'gpt-4o-mini' },
  deepseek: { baseURL: 'https://api.deepseek.com', model: 'deepseek-chat' },
  qwen: { baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
  moonshot: { baseURL: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
  zhipu: { baseURL: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash' },
  baichuan: { baseURL: 'https://api.baichuan-ai.com/v1', model: 'Baichuan4' },
  yi: { baseURL: 'https://api.lingyiwanwu.com/v1', model: 'yi-lightning' },
  custom: { model: 'gpt-4o-mini' }
}

export const directorOutputSchema = z.object({
  style: z.string().min(1),
  storyboard: z.array(z.object({
    index: z.coerce.number().int().positive(),
    scene: z.string().min(1),
    visual: z.string().min(1),
    camera: z.string().min(1),
    duration: z.coerce.string().min(1)
  })).min(3).max(8),
  cameraDesign: z.preprocess((value) => {
    if (Array.isArray(value)) return value
    if (typeof value === 'string') return value.split(/[；;\n]/).map((item) => item.trim()).filter(Boolean)
    return value
  }, z.array(z.string().min(1)).min(1)),
  videoPrompt: z.string().min(1),
  musicSuggestion: z.string().min(1)
})

function getProvider() {
  const provider = (process.env.LLM_PROVIDER || 'openai').toLowerCase() as LlmProvider
  if (!providerDefaults[provider]) throw new Error('不支持的 LLM_PROVIDER')
  return provider
}

function getApiKey(provider: LlmProvider) {
  return process.env.LLM_API_KEY || process.env[`${provider.toUpperCase()}_API_KEY`] || process.env.OPENAI_API_KEY
}

function resolveLlmConfig(settings?: LlmRequestSettings) {
  if (settings) {
    const defaults = providerDefaults[settings.provider]
    return {
      apiKey: settings.apiKey,
      baseURL: settings.baseURL || defaults.baseURL,
      model: settings.model || defaults.model,
      jsonMode: settings.jsonMode !== false
    }
  }

  const provider = getProvider()
  const apiKey = getApiKey(provider)
  if (!apiKey) throw new Error('缺少大模型 API Key')

  return {
    apiKey,
    baseURL: process.env.LLM_BASE_URL || providerDefaults[provider].baseURL,
    model: process.env.LLM_MODEL || (provider === 'openai' ? process.env.OPENAI_MODEL : undefined) || providerDefaults[provider].model,
    jsonMode: process.env.LLM_JSON_MODE !== 'false'
  }
}

function extractJson(content: string) {
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fenced?.[1]) return fenced[1]

  const start = content.indexOf('{')
  const end = content.lastIndexOf('}')
  if (start >= 0 && end > start) return content.slice(start, end + 1)

  return content
}

function generateDemoDirectorResult(idea: string): DirectorResult {
  return {
    idea,
    style: '暗黑电影感，霓虹边缘光，低饱和蓝黑色调，带轻微胶片颗粒。',
    storyboard: [
      { index: 1, scene: '开场建立世界观', visual: `主角站在与“${idea}”相关的巨大空间前，雨雾和逆光勾勒剪影。`, camera: '24mm 广角低机位缓慢推进', duration: '4s' },
      { index: 2, scene: '情绪推进', visual: '特写手部、眼神与环境细节，画面中出现关键线索。', camera: '85mm 浅景深手持轻微晃动', duration: '5s' },
      { index: 3, scene: '冲突爆发', visual: '光源突然变化，人物穿过强烈明暗交界，动作节奏加快。', camera: '跟拍横移加快速推近', duration: '6s' },
      { index: 4, scene: '结尾留白', visual: '主角回望镜头，远处出现开放式结局的视觉符号。', camera: '缓慢拉远至大全景', duration: '5s' }
    ],
    cameraDesign: [
      '用低机位建立压迫感，镜头运动保持克制。',
      '关键情绪点切换到浅景深特写，突出人物心理。',
      '高潮段落使用跟拍和轻微手持，制造真实紧张感。'
    ],
    videoPrompt: `Cinematic dark film scene, ${idea}, neon rim light, rain mist, low key lighting, dramatic composition, 24mm wide angle, shallow depth of field, film grain, high detail, moody atmosphere`,
    musicSuggestion: '低频弦乐 Drone + 轻微电子脉冲，高潮加入金属打击，结尾保留环境空响。'
  }
}

export async function generateDirectorResult(idea: string, settings?: LlmRequestSettings): Promise<DirectorResult> {
  if (process.env.DEMO_MODE === 'true' || process.env.LLM_MOCK === 'true') return generateDemoDirectorResult(idea)

  const config = resolveLlmConfig(settings)
  const client = new OpenAI({ apiKey: config.apiKey, baseURL: config.baseURL })
  const completion = await client.chat.completions.create({
    model: config.model,
    temperature: 0.8,
    ...(config.jsonMode ? { response_format: { type: 'json_object' as const } } : {}),
    messages: [
      {
        role: 'system',
        content: '你是资深电影导演、分镜师和 AI 视频提示词专家。只输出 JSON，字段为 style、storyboard、cameraDesign、videoPrompt、musicSuggestion。storyboard 每项包含 index、scene、visual、camera、duration。'
      },
      {
        role: 'user',
        content: `根据这个视频创意生成一个适合 AI 视频制作的导演方案：${idea}`
      }
    ]
  })

  const content = completion.choices[0]?.message?.content
  if (!content) throw new Error('大模型未返回内容')

  const parsed = directorOutputSchema.parse(JSON.parse(extractJson(content)))
  return { idea, ...parsed }
}
