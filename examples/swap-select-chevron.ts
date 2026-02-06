import { FigmaAgent } from '../server/agent-client.js'
import { readFileSync } from 'fs'
import { join } from 'path'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — swapping Select chevrons to MDI chevron-down')

  // Import chevron-down as a local component
  const svgPath = join(process.cwd(), 'node_modules', '@mdi', 'svg', 'svg', 'chevron-down.svg')
  const svgContent = readFileSync(svgPath, 'utf-8')

  const chevronCompId = await agent.importSvg({
    svgContent,
    name: 'Icons / Chevron Down',
    asComponent: true,
    x: -500,
    y: -450,
    size: 24,
  })
  console.log(`Created chevron-down component: ${chevronCompId}`)

  // All 4 Select variants and their Chevron frame info
  const variants = [
    { id: '8:114', chevronId: '8:116', rectIds: ['8:117', '8:118'] },
    { id: '8:119', chevronId: '8:121', rectIds: ['8:122', '8:123'] },
    { id: '8:124', chevronId: '8:126', rectIds: ['8:127', '8:128'] },
    { id: '8:129', chevronId: '8:131', rectIds: ['8:132', '8:133'] },
  ]

  for (const v of variants) {
    // Delete the old rotated rectangles
    for (const rectId of v.rectIds) {
      await agent.deleteNode(rectId)
    }

    // Delete the old Chevron frame
    await agent.deleteNode(v.chevronId)

    // Create chevron instance directly inside the variant (auto-layout will position it)
    const instanceId = await agent.createInstance(chevronCompId, 0, 0, v.id)
    await agent.send('RESIZE', { nodeId: instanceId, width: 16, height: 16 })

    const detail = await agent.getNode(v.id, 1) as any
    console.log(`  ${detail.name} → chevron instance ${instanceId}`)
  }

  await agent.send('ZOOM_TO', { nodeIds: ['8:134'] })
  await agent.notify('Select chevrons updated to MDI icons!')
  console.log('\nDone!')
  agent.disconnect()
}

main().catch(console.error)
