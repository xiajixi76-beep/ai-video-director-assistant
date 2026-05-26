export interface Shot {
  index: number
  scene: string
  visual: string
  camera: string
  duration: string
}

export interface DirectorResult {
  id?: string
  clientId?: string
  idea: string
  style: string
  storyboard: Shot[]
  cameraDesign: string[]
  videoPrompt: string
  musicSuggestion: string
  createdAt?: string
}

export type LlmProvider = 'openai' | 'deepseek' | 'qwen' | 'moonshot' | 'zhipu' | 'baichuan' | 'yi' | 'custom'

export interface UserLlmSettings {
  enabled: boolean
  provider: LlmProvider
  apiKey: string
  model?: string
  baseURL?: string
  jsonMode?: boolean
}
