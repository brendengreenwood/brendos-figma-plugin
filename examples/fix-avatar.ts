import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 15000 })
  await agent.connect()

  const cards = await agent.findNodes({ name: 'Organisms / User Profile Card' })
  const card = cards.find((n: any) => n.type === 'FRAME')
  if (!card) { console.log('not found'); agent.disconnect(); return }

  const deep = await agent.getNode(card.id, 5)

  function findByName(node: any, name: string): any {
    if (node.name === name) return node
    if (node.children) {
      for (const c of node.children) {
        const found = findByName(c, name)
        if (found) return found
      }
    }
    return null
  }

  const avatar = findByName(deep, 'Avatar')
  if (avatar) {
    // Fix avatar: needs to be fixed size, not hugging text
    await agent.send('SET_LAYOUT_ALIGN', {
      nodeId: avatar.id,
      primaryAxisSizingMode: 'FIXED',
      counterAxisSizingMode: 'FIXED',
    })
    await agent.resize(avatar.id, 48, 48)
    console.log('Avatar fixed to 48x48')
  }

  // Also fix actions row to stretch
  const actions = findByName(deep, 'Actions')
  if (actions) {
    await agent.send('SET_PROPERTY', { nodeId: actions.id, property: 'layoutAlign', value: 'STRETCH' })
    console.log('Actions stretched')
  }

  const result = await agent.getNode(card.id, 2)
  console.log('\nFinal: ' + Math.round(result.width) + 'x' + Math.round(result.height))
  for (const c of result.children || []) {
    console.log('  ' + c.name + ': ' + Math.round(c.width) + 'x' + Math.round(c.height))
  }

  await agent.zoomTo([card.id])
  await agent.notify('Avatar + actions fixed!')
  agent.disconnect()
}

main().catch(console.error)
