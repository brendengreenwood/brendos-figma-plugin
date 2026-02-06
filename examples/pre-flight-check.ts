import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — pre-flight check\n')

  // Get text styles
  const styles = await agent.getStyles()
  console.log('=== Text Styles ===')
  for (const s of styles.textStyles) {
    console.log(`  "${s.name}" → ${s.id}`)
  }

  // Find icon components
  const flowers = await agent.findNodes({ name: 'Icons / Flower' })
  const chevrons = await agent.findNodes({ name: 'Icons / Chevron Down' })
  console.log(`\nFlower: ${flowers.map((n: any) => `${n.id} (${n.type})`).join(', ') || 'NOT FOUND'}`)
  console.log(`Chevron: ${chevrons.map((n: any) => `${n.id} (${n.type})`).join(', ') || 'NOT FOUND'}`)

  // Get page layout — everything in the atoms area
  const page = await agent.getPage(1)
  console.log('\n=== All page nodes sorted by Y ===')
  const sorted = page
    .filter((n: any) => n.y >= 300)
    .sort((a: any, b: any) => a.y - b.y)
  for (const n of sorted) {
    console.log(`  y=${n.y} x=${n.x} ${n.type} "${n.name}" (${n.id}) ${n.width}x${n.height}`)
  }

  agent.disconnect()
}

main().catch(console.error)
