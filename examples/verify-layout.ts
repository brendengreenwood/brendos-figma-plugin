import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Verifying page layout...\n')

  const page = await agent.getPage(1)
  const sorted = page.sort((a: any, b: any) => a.y - b.y)

  let prevBottom = 0
  let overlaps = 0

  for (const n of sorted) {
    const bottom = n.y + n.height
    const overlap = n.y < prevBottom ? `  ⚠ OVERLAP with prev (prevBottom=${prevBottom})` : ''
    if (overlap) overlaps++
    console.log(`y:${n.y}-${bottom} x:${n.x} ${n.type} "${n.name}" (${n.id}) ${n.width}x${n.height}${overlap}`)
    if (bottom > prevBottom) prevBottom = bottom
  }

  console.log(`\n${overlaps > 0 ? `⚠ ${overlaps} overlaps detected` : '✓ No overlaps — layout is clean'}`)

  // Check button component sets specifically
  const buttons = await agent.findNodes({ name: 'Atoms / Button*' })
  console.log('\n=== Button Component Sets ===')
  for (const b of buttons) {
    if (b.type === 'COMPONENT_SET') {
      const node = await agent.getNode(b.id, 1)
      const childCount = (node as any).children?.length || 0
      console.log(`  "${b.name}" (${b.id}) at y:${b.y} — ${childCount} variants`)
    }
  }

  agent.disconnect()
}

main().catch(console.error)
