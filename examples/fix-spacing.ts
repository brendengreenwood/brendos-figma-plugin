import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Fixing spacing below button grid...\n')

  const SHIFT = 28
  const nodesToShift = [
    '8:40', '8:41', '8:42', '8:43', '8:44', '8:45', '8:46', '8:47',
    '8:71', '8:95',
    '5:692', '5:693', '5:612',
    '5:694', '5:695', '5:633',
    '8:108', '8:134',
  ]

  for (const id of nodesToShift) {
    try {
      const n = await agent.getNode(id, 0) as any
      await agent.send('MOVE', { nodeId: id, x: n.x, y: n.y + SHIFT })
      console.log(`  ${id} "${n.name}" y:${n.y} → y:${n.y + SHIFT}`)
    } catch (e: any) {
      console.log(`  SKIP ${id}: ${e.message}`)
    }
  }

  console.log('\nDone!')
  agent.disconnect()
}

main().catch(console.error)
