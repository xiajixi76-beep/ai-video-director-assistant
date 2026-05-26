import type { ReactNode } from 'react'
import { View, Text } from '@tarojs/components'
import './SectionCard.scss'

interface Props {
  title: string
  children: ReactNode
}

export function SectionCard({ title, children }: Props) {
  return (
    <View className='section-card'>
      <Text className='section-title'>{title}</Text>
      <View className='section-body'>{children}</View>
    </View>
  )
}
