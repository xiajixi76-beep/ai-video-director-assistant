import { randomUUID } from 'crypto'
import { Router } from 'express'
import { z } from 'zod'
import { directorOutputSchema, generateDirectorResult } from '../services/llm.js'
import type { LlmProvider } from '../services/llm.js'
import type { DirectorResult } from '../types/director.js'

const router = Router()
const providerSchema = z.enum(['openai', 'deepseek', 'qwen', 'moonshot', 'zhipu', 'baichuan', 'yi', 'custom'])
const privateHostPattern = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|\[::1\]$)/i
const llmSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  provider: providerSchema,
  apiKey: z.string().trim().min(8).max(300),
  model: z.string().trim().min(1).max(120).optional(),
  baseURL: z.string().trim().url().max(300).optional(),
  jsonMode: z.boolean().optional()
}).superRefine((settings, ctx) => {
  if (settings.provider === 'custom' && !settings.baseURL) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['baseURL'], message: '自定义模型需要 Base URL' })
  }

  if (settings.baseURL) {
    let url: URL
    try {
      url = new URL(settings.baseURL)
    } catch {
      return
    }

    if (process.env.NODE_ENV === 'production') {
      if (url.protocol !== 'https:') {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['baseURL'], message: '生产环境 Base URL 必须使用 HTTPS' })
      }
      if (privateHostPattern.test(url.hostname)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['baseURL'], message: '生产环境 Base URL 不能指向本机或私网地址' })
      }
    }
  }
})
const generateSchema = z.object({
  idea: z.string().trim().min(2).max(240),
  llmSettings: llmSettingsSchema.optional()
})
const idSchema = z.string().uuid()
const clientIdSchema = z.string().trim().min(8).max(80).regex(/^[\w-]+$/)
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>()
const demoPlans: DirectorResult[] = []

function isDemoMode() {
  return process.env.DEMO_MODE === 'true'
}

function getClientId(req: { header(name: string): string | undefined }) {
  return clientIdSchema.parse(req.header('x-client-id'))
}

function assertGenerateRateLimit(clientId: string) {
  const limit = Number(process.env.GENERATE_RATE_LIMIT_PER_HOUR || 20)
  const now = Date.now()
  const bucket = rateLimitBuckets.get(clientId)

  if (!bucket || bucket.resetAt <= now) {
    rateLimitBuckets.set(clientId, { count: 1, resetAt: now + 60 * 60 * 1000 })
    return
  }

  if (bucket.count >= limit) {
    throw Object.assign(new Error('请求过于频繁'), { statusCode: 429 })
  }

  bucket.count += 1
}

async function getSupabase() {
  const { supabase } = await import('../services/supabase.js')
  return supabase
}

function toResult(row: Record<string, any>): DirectorResult {
  const output = directorOutputSchema.parse({
    style: row.style,
    storyboard: row.storyboard,
    cameraDesign: row.camera_design,
    videoPrompt: row.video_prompt,
    musicSuggestion: row.music_suggestion
  })

  return {
    id: row.id,
    clientId: row.client_id,
    idea: row.idea,
    ...output,
    createdAt: row.created_at
  }
}

router.post('/generate', async (req, res, next) => {
  try {
    const clientId = getClientId(req)
    assertGenerateRateLimit(clientId)
    const { idea, llmSettings } = generateSchema.parse(req.body)
    const result = await generateDirectorResult(idea, llmSettings ? {
      provider: llmSettings.provider as LlmProvider,
      apiKey: llmSettings.apiKey,
      model: llmSettings.model,
      baseURL: llmSettings.baseURL,
      jsonMode: llmSettings.jsonMode
    } : undefined)

    if (isDemoMode()) {
      const saved = {
        ...result,
        id: randomUUID(),
        clientId,
        createdAt: new Date().toISOString()
      }
      demoPlans.unshift(saved)
      res.status(201).json(saved)
      return
    }

    const supabase = await getSupabase()
    const { data, error } = await supabase
      .from('director_plans')
      .insert({
        client_id: clientId,
        idea: result.idea,
        style: result.style,
        storyboard: result.storyboard,
        camera_design: result.cameraDesign,
        video_prompt: result.videoPrompt,
        music_suggestion: result.musicSuggestion
      })
      .select('*')
      .single()

    if (error) throw error
    res.status(201).json(toResult(data))
  } catch (error) {
    next(error)
  }
})

router.get('/history', async (req, res, next) => {
  try {
    const clientId = getClientId(req)

    if (isDemoMode()) {
      res.json(demoPlans.filter((plan) => plan.clientId === clientId).slice(0, 50))
      return
    }

    const supabase = await getSupabase()
    const { data, error } = await supabase
      .from('director_plans')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) throw error
    res.json((data || []).map(toResult))
  } catch (error) {
    next(error)
  }
})

router.get('/history/:id', async (req, res, next) => {
  try {
    const clientId = getClientId(req)
    const id = idSchema.parse(req.params.id)

    if (isDemoMode()) {
      const plan = demoPlans.find((item) => item.clientId === clientId && item.id === id)
      if (!plan) throw Object.assign(new Error('方案不存在'), { statusCode: 404 })
      res.json(plan)
      return
    }

    const supabase = await getSupabase()
    const { data, error } = await supabase
      .from('director_plans')
      .select('*')
      .eq('client_id', clientId)
      .eq('id', id)
      .single()

    if (error) throw error
    res.json(toResult(data))
  } catch (error) {
    next(error)
  }
})

export default router
