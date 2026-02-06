import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 15000 })
  await agent.connect()

  const cards = await agent.findNodes({ name: 'Organisms / User Profile Card' })
  const card = cards.find((n: any) => n.type === 'FRAME')
  if (!card) {
    console.log('Card not found — deleting stale nodes and rebuilding')
    agent.disconnect()
    return
  }
  console.log('Card: ' + card.id + ' ' + Math.round(card.width) + 'x' + Math.round(card.height))

  // Resize to reasonable size first
  await agent.resize(card.id, 380, 300)

  // Re-apply auto-layout
  await agent.createAutoLayout(card.id, 'VERTICAL', 16, { top: 20, right: 20, bottom: 20, left: 20 })
  await agent.send('SET_LAYOUT_ALIGN', {
    nodeId: card.id,
    primaryAxisSizingMode: 'AUTO',
    counterAxisSizingMode: 'FIXED',
  })

  // Force all children to stretch
  const deep = await agent.getNode(card.id, 2)
  for (const c of deep.children || []) {
    if (c.type === 'FRAME' || c.type === 'INSTANCE') {
      await agent.send('SET_PROPERTY', { nodeId: c.id, property: 'layoutAlign', value: 'STRETCH' })
      console.log('  ' + c.name + ' -> STRETCH (' + Math.round(c.width) + 'x' + Math.round(c.height) + ')')
    }
  }

  const result = await agent.getNode(card.id, 2)
  console.log('\nFinal: ' + Math.round(result.width) + 'x' + Math.round(result.height))
  for (const c of result.children || []) {
    console.log('  ' + c.name + ': ' + Math.round(c.width) + 'x' + Math.round(c.height))
    if (c.children) {
      for (const gc of c.children) {
        console.log('    ' + gc.name + ': ' + Math.round(gc.width) + 'x' + Math.round(gc.height))
      }
    }
  }

  await agent.zoomTo([card.id])
  await agent.notify('Card fixed!')
  agent.disconnect()
}

main().catch(console.error)
