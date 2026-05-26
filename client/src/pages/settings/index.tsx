import { useState } from 'react'
import { Button, Input, Picker, Switch, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import type { LlmProvider, UserLlmSettings } from '../../types'
import './index.scss'

const STORAGE_KEY = 'directorLlmSettings'
const providers: Array<{ label: string; value: LlmProvider; model: string; baseURL?: string }> = [
  { label: 'OpenAI', value: 'openai', model: 'gpt-4o-mini' },
  { label: 'DeepSeek', value: 'deepseek', model: 'deepseek-chat' },
  { label: '通义千问', value: 'qwen', model: 'qwen-plus' },
  { label: 'Moonshot', value: 'moonshot', model: 'moonshot-v1-8k' },
  { label: '智谱', value: 'zhipu', model: 'glm-4-flash' },
  { label: '百川', value: 'baichuan', model: 'Baichuan4' },
  { label: '零一万物', value: 'yi', model: 'yi-lightning' },
  { label: '自定义', value: 'custom', model: 'gpt-4o-mini', baseURL: 'https://your-endpoint.example/v1' }
]

function defaultSettings(): UserLlmSettings {
  return { enabled: false, provider: 'deepseek', apiKey: '', model: 'deepseek-chat', jsonMode: true }
}

function isSettings(value: unknown): value is UserLlmSettings {
  if (!value || typeof value !== 'object') return false
  const settings = value as UserLlmSettings
  return typeof settings.enabled === 'boolean' && providers.some((item) => item.value === settings.provider)
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<UserLlmSettings>(defaultSettings())
  const providerIndex = Math.max(0, providers.findIndex((item) => item.value === settings.provider))
  const provider = providers[providerIndex]

  useDidShow(() => {
    const saved = Taro.getStorageSync<unknown>(STORAGE_KEY)
    if (isSettings(saved)) setSettings({ ...defaultSettings(), ...saved })
  })

  function update(patch: Partial<UserLlmSettings>) {
    setSettings((current) => ({ ...current, ...patch }))
  }

  function selectProvider(index: number) {
    const next = providers[index]
    update({ provider: next.value, model: next.model, baseURL: next.value === 'custom' ? next.baseURL : '' })
  }

  function save() {
    const apiKey = settings.apiKey.trim()
    const baseURL = settings.baseURL?.trim()

    if (settings.enabled && !apiKey) {
      Taro.showToast({ title: '请输入 API Key', icon: 'none' })
      return
    }

    if (settings.enabled && settings.provider === 'custom' && !baseURL) {
      Taro.showToast({ title: '请输入 Base URL', icon: 'none' })
      return
    }

    Taro.setStorageSync(STORAGE_KEY, {
      ...settings,
      apiKey,
      model: settings.model?.trim(),
      baseURL,
      jsonMode: settings.jsonMode !== false
    })
    Taro.showToast({ title: '已保存', icon: 'success' })
  }

  function clear() {
    Taro.removeStorageSync(STORAGE_KEY)
    setSettings(defaultSettings())
    Taro.showToast({ title: '已清除', icon: 'success' })
  }

  return (
    <View className='settings-page'>
      <View className='header'>
        <Text className='eyebrow'>MODEL ACCESS</Text>
        <Text className='title'>模型设置</Text>
        <Text className='subtitle'>API Key 仅保存在本机微信存储中，生成时发送到后端调用，不会写入历史记录或 Supabase。</Text>
      </View>

      <View className='card row'>
        <View>
          <Text className='field-title'>启用自定义 API</Text>
          <Text className='field-desc'>关闭时使用服务器默认模型。</Text>
        </View>
        <Switch checked={settings.enabled} color='#d8b56d' onChange={(event) => update({ enabled: event.detail.value })} />
      </View>

      <View className='card'>
        <Text className='field-title'>模型服务商</Text>
        <Picker mode='selector' range={providers.map((item) => item.label)} value={providerIndex} onChange={(event) => selectProvider(Number(event.detail.value))}>
          <View className='picker'>{provider.label}</View>
        </Picker>

        <Text className='field-title'>API Key</Text>
        <Input className='input' password value={settings.apiKey} placeholder='sk-...' onInput={(event) => update({ apiKey: event.detail.value })} />

        <Text className='field-title'>模型名称</Text>
        <Input className='input' value={settings.model || ''} placeholder={provider.model} onInput={(event) => update({ model: event.detail.value })} />

        <Text className='field-title'>Base URL</Text>
        <Input className='input' value={settings.baseURL || ''} placeholder={provider.baseURL || '默认接口，可不填'} onInput={(event) => update({ baseURL: event.detail.value })} />

        <View className='row json-row'>
          <View>
            <Text className='field-title'>JSON Mode</Text>
            <Text className='field-desc'>模型不支持 response_format 时可关闭。</Text>
          </View>
          <Switch checked={settings.jsonMode !== false} color='#d8b56d' onChange={(event) => update({ jsonMode: event.detail.value })} />
        </View>
      </View>

      <Button className='save-button' onClick={save}>保存设置</Button>
      <Button className='clear-button' onClick={clear}>清除本机 API 设置</Button>
    </View>
  )
}
