import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent()
  await agent.connect()
  console.log('Connected to Figma')

  const selection = await agent.getSelection()
  if (selection.length === 0) {
    console.log('No nodes selected. Select some frames to arrange into a grid.')
    agent.disconnect()
    return
  }

  const columns = Math.ceil(Math.sqrt(selection.length))
  const gap = 40
  const maxWidth = Math.max(...selection.map((n) => n.width))
  const maxHeight = Math.max(...selection.map((n) => n.height))

  const commands = selection.map((node, i) => {
    const col = i % columns
    const row = Math.floor(i / columns)
    return {
      command: 'MOVE',
      params: {
        nodeId: node.id,
        x: col * (maxWidth + gap),
        y: row * (maxHeight + gap),
      },
    }
  })

  await agent.batch(commands)
  await agent.zoomTo(selection.map((n) => n.id))
  await agent.notify(`Arranged ${selection.length} nodes in a ${columns}-column grid`)

  console.log(`Arranged ${selection.length} nodes into a grid`)
  agent.disconnect()
}

main().catch(console.error)
