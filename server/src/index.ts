import cors from 'cors'
import 'dotenv/config'
import express from 'express'
import { ZodError } from 'zod'
import directorRouter from './routes/director.js'

const app = express()
const port = Number(process.env.PORT || 3000)
const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean)

app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : false }))
app.use(express.json({ limit: '1mb' }))

app.get('/health', (_req, res) => {
  res.json({ ok: true })
})

app.use('/api', directorRouter)

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof ZodError) {
    res.status(400).json({ message: '请求参数不合法', issues: error.issues })
    return
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    typeof error.statusCode === 'number'
  ) {
    res.status(error.statusCode).json({ message: error instanceof Error ? error.message : '请求失败' })
    return
  }

  console.error(error instanceof Error ? error.message : 'Unknown error')
  res.status(500).json({ message: '服务器错误' })
})

app.listen(port, () => {
  console.log(`AI视频导演助手 API 已启动：http://localhost:${port}`)
})
