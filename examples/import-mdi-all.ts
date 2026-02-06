import { FigmaAgent } from '../server/agent-client.js'
import { readFileSync } from 'fs'
import { join } from 'path'

const ICON_SIZE = 24
const GRID_COLUMNS = 20
const GRID_SPACING = 8
const CELL_SIZE = ICON_SIZE + GRID_SPACING
const CATEGORY_GAP = 48
const BATCH_SIZE = 20

interface MdiMeta {
  name: string
  tags: string[]
  deprecated: boolean
}

interface CategoryGroup {
  name: string
  icons: string[]
}

function buildCategories(meta: MdiMeta[]): CategoryGroup[] {
  const map = new Map<string, string[]>()

  for (const icon of meta) {
    if (icon.deprecated || icon.tags.length === 0) continue
    const primary = icon.tags[0]
    if (!map.has(primary)) map.set(primary, [])
    map.get(primary)!.push(icon.name)
  }

  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([name, icons]) => ({ name, icons: icons.sort() }))
}

async function main(): Promise<void> {
  const metaPath = join(process.cwd(), 'node_modules', '@mdi', 'svg', 'meta.json')
  const svgDir = join(process.cwd(), 'node_modules', '@mdi', 'svg', 'svg')
  const meta: MdiMeta[] = JSON.parse(readFileSync(metaPath, 'utf-8'))

  const categories = buildCategories(meta)
  const totalIcons = categories.reduce((sum, c) => sum + c.icons.length, 0)

  console.log(`${categories.length} categories, ${totalIcons} icons (deduplicated, no deprecated)`)

  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected to Figma')

  await agent.notify(`Importing ${totalIcons} MDI icons across ${categories.length} categories...`)

  let cursorY = 0
  let totalCreated = 0
  const startTime = Date.now()

  for (const category of categories) {
    const catStart = Date.now()

    await agent.createText({
      text: `${category.name} (${category.icons.length})`,
      x: 0,
      y: cursorY,
      fontSize: 14,
      fontWeight: 'Bold',
      fills: [{ color: '#666666' }],
    })

    const gridY = cursorY + 28

    for (let b = 0; b < category.icons.length; b += BATCH_SIZE) {
      const batch = category.icons.slice(b, b + BATCH_SIZE)
      const promises = []

      for (let j = 0; j < batch.length; j++) {
        const idx = b + j
        const col = idx % GRID_COLUMNS
        const row = Math.floor(idx / GRID_COLUMNS)

        const svgPath = join(svgDir, `${batch[j]}.svg`)
        const svgContent = readFileSync(svgPath, 'utf-8')

        promises.push(
          agent.importSvg({
            svgContent,
            name: `Icons / ${category.name} / ${batch[j]}`,
            asComponent: true,
            x: col * CELL_SIZE,
            y: gridY + row * CELL_SIZE,
            size: ICON_SIZE,
          })
        )
      }

      await Promise.all(promises)
    }

    totalCreated += category.icons.length
    const rows = Math.ceil(category.icons.length / GRID_COLUMNS)
    cursorY = gridY + rows * CELL_SIZE + CATEGORY_GAP

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1)
    const catTime = ((Date.now() - catStart) / 1000).toFixed(1)
    console.log(`  ${category.name.padEnd(35)} ${String(category.icons.length).padStart(4)} icons  (${catTime}s)  [${totalCreated}/${totalIcons} total, ${elapsed}s elapsed]`)
  }

  const totalTime = ((Date.now() - startTime) / 1000).toFixed(1)
  await agent.notify(`Done! ${totalCreated} icon components in ${totalTime}s`)
  console.log(`\nFinished: ${totalCreated} components in ${totalTime}s`)
  agent.disconnect()
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
