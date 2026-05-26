import Taro from '@tarojs/taro'
import type { DirectorResult, UserLlmSettings } from './types'

const API_BASE_URL = (
  typeof process !== 'undefined' ? process.env.TARO_APP_API_BASE_URL : undefined
) || 'http://localhost:3000/api'
const CLIENT_ID_STORAGE_KEY = 'directorClientId'

function getClientId() {
  const stored = Taro.getStorageSync<string>(CLIENT_ID_STORAGE_KEY)
  if (stored) return stored

  const clientId = `wx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`
  Taro.setStorageSync(CLIENT_ID_STORAGE_KEY, clientId)
  return clientId
}

function request<T>(url: string, method: 'GET' | 'POST', data?: unknown) {
  return Taro.request<T>({
    url: `${API_BASE_URL}${url}`,
    method,
    data,
    header: {
      'content-type': 'application/json',
      'x-client-id': getClientId()
    }
  }).then((res) => {
    if (res.statusCode < 200 || res.statusCode >= 300) {
      const data = res.data as { message?: string }
      throw new Error(data?.message || `请求失败：${res.statusCode}`)
    }
    return res.data
  })
}

export function generateDirectorPlan(idea: string, llmSettings?: UserLlmSettings) {
  const enabledSettings = llmSettings?.enabled ? {
    enabled: true,
    provider: llmSettings.provider,
    apiKey: llmSettings.apiKey.trim(),
    ...(llmSettings.model?.trim() ? { model: llmSettings.model.trim() } : {}),
    ...(llmSettings.baseURL?.trim() ? { baseURL: llmSettings.baseURL.trim() } : {}),
    jsonMode: llmSettings.jsonMode !== false
  } : undefined

  return request<DirectorResult>('/generate', 'POST', {
    idea,
    llmSettings: enabledSettings
  })
}

export function fetchHistory() {
  return request<DirectorResult[]>('/history', 'GET')
}

export function fetchHistoryDetail(id: string) {
  return request<DirectorResult>(`/history/${encodeURIComponent(id)}`, 'GET')
}
