import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent()
  await agent.connect()
  console.log('Connected to Figma')

  const frameId = await agent.createFrame({
    name: 'Card',
    x: 0,
    y: 0,
    width: 320,
    height: 200,
  })

  await agent.batch([
    { command: 'SET_FILLS', params: { nodeId: frameId, fills: [{ color: '#FFFFFF' }] } },
    { command: 'SET_CORNER_RADIUS', params: { nodeId: frameId, radius: 12 } },
    {
      command: 'SET_EFFECTS',
      params: {
        nodeId: frameId,
        effects: [
          {
            type: 'DROP_SHADOW',
            color: { r: 0, g: 0, b: 0, a: 0.1 },
            offset: { x: 0, y: 4 },
            radius: 12,
            visible: true,
          },
        ],
      },
    },
  ])

  const titleId = await agent.createText({
    text: 'Hello from Claude',
    x: 20,
    y: 20,
    fontSize: 24,
    fontWeight: 'Bold',
    fills: [{ color: '#1A1A1A' }],
    parentId: frameId,
  })

  const descId = await agent.createText({
    text: 'This card was created programmatically by an AI agent controlling the Figma canvas through a WebSocket bridge.',
    x: 20,
    y: 56,
    fontSize: 14,
    fills: [{ color: '#666666' }],
    parentId: frameId,
  })

  await agent.createAutoLayout(frameId, 'VERTICAL', 12, { top: 20, right: 20, bottom: 20, left: 20 })
  await agent.zoomTo([frameId])
  await agent.notify('Card created!')

  console.log(`Created card: ${frameId}`)
  agent.disconnect()
}

main().catch(console.error)
