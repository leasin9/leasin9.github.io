import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Keep navigation derived from content: adding a Markdown file is enough.
export function createSidebar(root, relative = '') {
  return readdirSync(join(root, relative), { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.') && entry.name !== 'public')
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }))
    .flatMap((entry) => {
      const path = relative ? `${relative}/${entry.name}` : entry.name

      if (entry.isDirectory()) {
        const items = createSidebar(root, path)
        return items.length ? [{ text: entry.name, collapsed: false, items }] : []
      }

      if (!entry.isFile() || !entry.name.endsWith('.md') || path === 'index.md') {
        return []
      }

      const content = readFileSync(join(root, path), 'utf8')
        .replace(/^\uFEFF/, '')
        .replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, '')
      const heading = content.match(/^#\s+(.+?)\s*#*\s*$/m)?.[1]
      const route = path.replace(/\.md$/, '.html').replace(/(^|\/)index\.html$/, '$1')

      return [{
        text: heading || entry.name.replace(/\.md$/, ''),
        link: `/${route.split('/').map(encodeURIComponent).join('/')}`
      }]
    })
}
