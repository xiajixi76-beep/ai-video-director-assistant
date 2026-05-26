import { useEffect, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { fetchHistoryDetail } from '../../api'
import { SectionCard } from '../../components/SectionCard'
import type { DirectorResult } from '../../types'
import './index.scss'

function isDirectorResult(value: unknown): value is DirectorResult {
  if (!value || typeof value !== 'object') return false

  const result = value as DirectorResult
  return (
    typeof result.idea === 'string' &&
    typeof result.style === 'string' &&
    Array.isArray(result.storyboard) &&
    Array.isArray(result.cameraDesign) &&
    typeof result.videoPrompt === 'string' &&
    typeof result.musicSuggestion === 'string'
  )
}

function formatResult(result: DirectorResult) {
  return [
    `创意：${result.idea}`,
    `视频风格：${result.style}`,
    '分镜脚本：',
    ...result.storyboard.map((shot) => `SHOT ${shot.index}\n${shot.scene}\n${shot.visual} · ${shot.camera} · ${shot.duration}`),
    '运镜设计：',
    ...result.cameraDesign,
    `AI 视频 Prompt：${result.videoPrompt}`,
    `配乐建议：${result.musicSuggestion}`
  ].join('\n\n')
}

function copyText(text: string, title: string) {
  Taro.setClipboardData({ data: text }).then(() => {
    Taro.showToast({ title, icon: 'success' })
  })
}

export default function ResultPage() {
  const router = useRouter()
  const [result, setResult] = useState<DirectorResult | null>(null)

  useEffect(() => {
    const id = router.params.id
    if (id) {
      fetchHistoryDetail(id)
        .then(setResult)
        .catch(() => Taro.showToast({ title: '加载失败', icon: 'none' }))
      return
    }

    const latest = Taro.getStorageSync<unknown>('latestDirectorResult')
    if (isDirectorResult(latest)) setResult(latest)
  }, [router.params.id])

  if (!result) {
    return <View className='result-page empty'>暂无方案</View>
  }

  return (
    <View className='result-page'>
      <View className='result-header'>
        <Text className='label'>创意</Text>
        <Text className='idea'>{result.idea}</Text>
        <View className='actions'>
          <Text className='action' onClick={() => copyText(result.videoPrompt, 'Prompt 已复制')}>复制 Prompt</Text>
          <Text className='action ghost' onClick={() => copyText(formatResult(result), '方案已复制')}>复制完整方案</Text>
        </View>
      </View>

      <SectionCard title='视频风格'>
        <Text>{result.style}</Text>
      </SectionCard>

      <SectionCard title='分镜脚本'>
        {result.storyboard.map((shot) => (
          <View className='shot' key={shot.index}>
            <Text className='shot-index'>SHOT {shot.index}</Text>
            <Text className='shot-text'>{shot.scene}</Text>
            <Text className='shot-meta'>{shot.visual} · {shot.camera} · {shot.duration}</Text>
          </View>
        ))}
      </SectionCard>

      <SectionCard title='运镜设计'>
        {result.cameraDesign.map((item) => <Text className='line' key={item}>{item}</Text>)}
      </SectionCard>

      <SectionCard title='AI 视频 Prompt'>
        <Text selectable>{result.videoPrompt}</Text>
      </SectionCard>

      <SectionCard title='配乐建议'>
        <Text>{result.musicSuggestion}</Text>
      </SectionCard>
    </View>
  )
}
