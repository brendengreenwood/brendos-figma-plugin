import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — setting icon buttons to hug content\n')

  const primarySet = await agent.getNode('8:71', 2)
  const ghostSet = await agent.getNode('8:95', 2)

  for (const set of [primarySet, ghostSet]) {
    for (const variant of (set as any).children || []) {
      await agent.send('SET_PROPERTY', { nodeId: variant.id, property: 'primaryAxisSizingMode', value: 'AUTO' })
      await agent.send('SET_PROPERTY', { nodeId: variant.id, property: 'counterAxisSizingMode', value: 'AUTO' })
      console.log(`  ${variant.name} (${variant.id}) → AUTO (hug)`)
    }
  }

  // Verify — should be 44x44 from 12 + 20 + 12
  for (const id of ['8:48', '8:72', '5:561']) {
    const node = await agent.getNode(id, 1) as any
    console.log(`\n${node.name}: ${node.width}x${node.height}`)
  }

  await agent.send('ZOOM_TO', { nodeIds: ['8:71', '8:95'] })
  await agent.notify('Icon buttons hugging content — should be 44x44!')
  console.log('\nDone!')
  agent.disconnect()
}

main().catch(console.error)
