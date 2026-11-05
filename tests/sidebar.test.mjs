import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { createSidebar } from '../docs/.vitepress/sidebar.mjs'

function fixture(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'markdown-sidebar-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), content)
  }
  return root
}

test('groups nested Markdown, reads headings and falls back to filenames', (t) => {
  const root = fixture(t, {
    'notes/02-fallback.md': 'No heading',
    'notes/01-first.md': '# 第一篇笔记',
    'notes/nested/topic.md': '---\ntitle: Metadata\n---\n# 深层文章'
  })
  assert.deepEqual(createSidebar(root), [{
    text: 'notes', collapsed: false, items: [
      { text: '第一篇笔记', link: '/notes/01-first.html' },
      { text: '02-fallback', link: '/notes/02-fallback.html' },
      { text: 'nested', collapsed: false, items: [{ text: '深层文章', link: '/notes/nested/topic.html' }] }
    ]
  }])
})

test('omits homepage, hidden content, assets and empty groups', (t) => {
  const root = fixture(t, {
    'index.md': '# 首页',
    '.vitepress/config.mjs': 'config',
    '.draft.md': '# Draft',
    'public/private.md': '# Asset',
    'assets/image.svg': '<svg/>',
    'visible.md': '# Visible'
  })
  assert.deepEqual(createSidebar(root), [{ text: 'Visible', link: '/visible.html' }])
})

test('encodes Unicode and reserved URL characters and supports directory indexes', (t) => {
  const root = fixture(t, {
    '笔记/index.md': '# 笔记首页',
    '笔记/问题 #1.md': '# 一个问题'
  })
  const items = createSidebar(root)[0].items
  assert.ok(items.some((item) => item.link === '/%E7%AC%94%E8%AE%B0/'))
  assert.ok(items.some((item) => item.link === '/%E7%AC%94%E8%AE%B0/%E9%97%AE%E9%A2%98%20%231.html'))
})

test('supports BOM, CRLF and closing heading markers', (t) => {
  const root = fixture(t, { 'note.md': '\uFEFF---\r\n# not a heading\r\n---\r\n# 正确标题 ##\r\n\r\n正文' })
  assert.deepEqual(createSidebar(root), [{ text: '正确标题', link: '/note.html' }])
})
