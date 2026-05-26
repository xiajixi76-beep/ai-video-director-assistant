import { useEffect, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { fetchHistory } from '../../api'
import type { DirectorResult } from '../../types'
import './index.scss'

export default function HistoryPage() {
  const [items, setItems] = useState<DirectorResult[]>([])
  const [loaded, setLoaded] = useState(false)

  async function loadHistory() {
    try {
      setItems(await fetchHistory())
    } catch (error) {
      Taro.showToast({ title: '历史记录加载失败', icon: 'none' })
    } finally {
      setLoaded(true)
    }
  }

  useEffect(() => {
    loadHistory()
  }, [])

  useDidShow(() => {
    if (loaded) loadHistory()
  })

  function openItem(item: DirectorResult) {
    if (item.id) Taro.navigateTo({ url: `/pages/result/index?id=${item.id}` })
  }

  return (
    <View className='history-page'>
      <Text className='page-title'>历史记录</Text>
      {items.length === 0 ? (
        <Text className='empty-text'>还没有生成过导演方案</Text>
      ) : (
        items.map((item) => (
          <View className='history-item' key={item.id} onClick={() => openItem(item)}>
            <Text className='history-idea'>{item.idea}</Text>
            <Text className='history-style'>{item.style}</Text>
            <Text className='history-time'>{item.createdAt}</Text>
          </View>
        ))
      )}
    </View>
  )
}
