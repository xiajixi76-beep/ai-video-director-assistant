import { useState } from 'react'
import { Button, Text, Textarea, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { generateDirectorPlan } from '../../api'
import type { UserLlmSettings } from '../../types'
import './index.scss'

const LLM_SETTINGS_KEY = 'directorLlmSettings'

function isUserLlmSettings(value: unknown): value is UserLlmSettings {
  if (!value || typeof value !== 'object') return false
  const settings = value as UserLlmSettings
  return typeof settings.enabled === 'boolean' && typeof settings.provider === 'string'
}

export default function IndexPage() {
  const [idea, setIdea] = useState('')
  const [loading, setLoading] = useState(false)
  const [llmSettings, setLlmSettings] = useState<UserLlmSettings | null>(null)

  useDidShow(() => {
    const saved = Taro.getStorageSync<unknown>(LLM_SETTINGS_KEY)
    setLlmSettings(isUserLlmSettings(saved) ? saved : null)
  })

  async function handleGenerate() {
    const trimmed = idea.trim()
    if (!trimmed) {
      Taro.showToast({ title: '请输入视频创意', icon: 'none' })
      return
    }

    if (llmSettings?.enabled && !llmSettings.apiKey.trim()) {
      Taro.showToast({ title: '请先填写 API Key', icon: 'none' })
      Taro.navigateTo({ url: '/pages/settings/index' })
      return
    }

    setLoading(true)
    Taro.showLoading({ title: 'AI 导演思考中' })
    try {
      const result = await generateDirectorPlan(trimmed, llmSettings || undefined)
      Taro.setStorageSync('latestDirectorResult', result)
      Taro.navigateTo({ url: '/pages/result/index' })
    } catch (error) {
      Taro.showToast({ title: error instanceof Error ? error.message : '生成失败，请稍后重试', icon: 'none' })
    } finally {
      Taro.hideLoading()
      setLoading(false)
    }
  }

  return (
    <View className='home-page'>
      <View className='hero'>
        <Text className='eyebrow'>AI CINEMA DIRECTOR</Text>
        <Text className='title'>把一句灵感变成可拍的视频方案</Text>
        <Text className='subtitle'>生成风格、分镜、运镜、视频 Prompt 与配乐建议。</Text>
      </View>

      <View className='model-card' onClick={() => Taro.navigateTo({ url: '/pages/settings/index' })}>
        <View>
          <Text className='model-label'>模型接入</Text>
          <Text className='model-value'>
            {llmSettings?.enabled ? `自定义 ${llmSettings.provider}${llmSettings.model ? ` / ${llmSettings.model}` : ''}` : '服务器默认模型'}
          </Text>
        </View>
        <Text className='model-action'>设置</Text>
      </View>

      <Textarea
        className='idea-input'
        value={idea}
        maxlength={240}
        placeholder='例如：一位宇航员在雨夜的重庆街头寻找遗失的月光'
        placeholderClass='idea-placeholder'
        onInput={(event) => setIdea(event.detail.value)}
      />

      <Button className='generate-button' loading={loading} disabled={loading} onClick={handleGenerate}>
        {loading ? '正在生成分镜' : '生成导演方案'}
      </Button>

      {loading && (
        <View className='loading-panel'>
          <Text className='loading-title'>AI 正在拆解创意</Text>
          <Text className='loading-text'>真模型生成通常需要 5-20 秒，请保持后端服务运行。</Text>
        </View>
      )}
    </View>
  )
}
