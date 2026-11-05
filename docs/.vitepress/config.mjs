import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'
import { createSidebar } from './sidebar.mjs'

export default defineConfig({
  lang: 'zh-CN',
  title: 'leasin9 的笔记',
  description: '用 Markdown 记录知识、想法和日常。',
  base: '/',
  // Keep .html URLs so direct visits work on GitHub Pages.
  cleanUrls: false,
  head: [['meta', { name: 'theme-color', content: '#3451b2' }]],
  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '开始使用', link: '/guide/getting-started' },
      { text: 'Markdown 示例', link: '/examples/markdown' }
    ],
    sidebar: createSidebar(fileURLToPath(new URL('..', import.meta.url))),
    outline: { level: [2, 3], label: '本页目录' },
    search: {
      provider: 'local',
      options: {
        locales: {
          root: {
            translations: {
              button: { buttonText: '搜索笔记', buttonAriaLabel: '搜索笔记' },
              modal: {
                noResultsText: '没有找到相关内容',
                resetButtonTitle: '清空搜索',
                footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' }
              }
            }
          }
        }
      }
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/leasin9/leasin9.github.io' }],
    editLink: {
      pattern: 'https://github.com/leasin9/leasin9.github.io/edit/main/docs/:path',
      text: '在 GitHub 上编辑此页'
    },
    docFooter: { prev: '上一篇', next: '下一篇' },
    returnToTopLabel: '返回顶部',
    sidebarMenuLabel: '文章目录',
    darkModeSwitchLabel: '切换主题',
    footer: { message: '用 Markdown 记录，让知识持续生长。', copyright: 'leasin9' }
  }
})
