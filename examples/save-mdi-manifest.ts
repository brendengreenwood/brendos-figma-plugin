import { readFileSync, writeFileSync, mkdirSync } from 'fs'
import { join } from 'path'

interface MdiMeta {
  name: string
  tags: string[]
  deprecated: boolean
}

const meta: MdiMeta[] = JSON.parse(
  readFileSync(join(process.cwd(), 'node_modules', '@mdi', 'svg', 'meta.json'), 'utf-8')
)

const map = new Map<string, string[]>()
for (const icon of meta) {
  if (icon.deprecated || icon.tags.length === 0) continue
  const primary = icon.tags[0]
  if (!map.has(primary)) map.set(primary, [])
  map.get(primary)!.push(icon.name)
}

const snapshot = {
  fileName: 'MDI Icon Library',
  timestamp: new Date().toISOString(),
  totalIcons: 5129,
  categories: [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([name, icons]) => ({ name, count: icons.length, icons: icons.sort() })),
}

mkdirSync('snapshots', { recursive: true })
const outPath = join('snapshots', 'mdi-icon-library.json')
writeFileSync(outPath, JSON.stringify(snapshot, null, 2))
console.log('Saved to', outPath)
console.log(snapshot.categories.length, 'categories,', snapshot.totalIcons, 'icons')
