import { FigmaAgent } from '../server/agent-client.js'
import { readFileSync } from 'fs'
import { join } from 'path'

const CATEGORY = 'Navigation'
const ICON_SIZE = 24
const GRID_COLUMNS = 16
const GRID_SPACING = 8
const CELL_SIZE = ICON_SIZE + GRID_SPACING

interface MdiMeta {
  name: string
  tags: string[]
  deprecated: boolean
}

async function main(): Promise<void> {
  const metaPath = join(process.cwd(), 'node_modules', '@mdi', 'svg', 'meta.json')
  const svgDir = join(process.cwd(), 'node_modules', '@mdi', 'svg', 'svg')
  const meta: MdiMeta[] = JSON.parse(readFileSync(metaPath, 'utf-8'))

  const icons = meta
    .filter(i => i.tags.includes(CATEGORY) && !i.deprecated)
    .sort((a, b) => a.name.localeCompare(b.name))

  console.log(`Found ${icons.length} icons in "${CATEGORY}"`)

  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected to Figma')

  await agent.notify(`Importing ${icons.length} MDI icons: ${CATEGORY}`)

  const BATCH_SIZE = 10

  for (let b = 0; b < icons.length; b += BATCH_SIZE) {
    const batch = icons.slice(b, b + BATCH_SIZE)
    const results = []

    for (let j = 0; j < batch.length; j++) {
      const idx = b + j
      const col = idx % GRID_COLUMNS
      const row = Math.floor(idx / GRID_COLUMNS)
      const x = col * CELL_SIZE
      const y = row * CELL_SIZE

      const svgPath = join(svgDir, `${batch[j].name}.svg`)
      const svgContent = readFileSync(svgPath, 'utf-8')

      results.push(
        agent.importSvg({
          svgContent,
          name: `Icons / ${CATEGORY} / ${batch[j].name}`,
          asComponent: true,
          x,
          y,
          size: ICON_SIZE,
        })
      )
    }

    await Promise.all(results)
    console.log(`  ${Math.min(b + BATCH_SIZE, icons.length)}/${icons.length} icons created`)
  }

  await agent.notify(`Done! Created ${icons.length} icon components.`)
  console.log(`\nFinished: ${icons.length} components for "${CATEGORY}"`)
  agent.disconnect()
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
