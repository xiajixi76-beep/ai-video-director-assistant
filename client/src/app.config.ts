export default defineAppConfig({
  pages: ['pages/index/index', 'pages/result/index', 'pages/history/index', 'pages/settings/index'],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#07070a',
    navigationBarTitleText: 'AI视频导演助手',
    navigationBarTextStyle: 'white',
    backgroundColor: '#07070a'
  },
  tabBar: {
    color: '#8b8b94',
    selectedColor: '#d8b56d',
    backgroundColor: '#07070a',
    borderStyle: 'black',
    list: [
      { pagePath: 'pages/index/index', text: '创作' },
      { pagePath: 'pages/history/index', text: '历史' }
    ]
  }
})
