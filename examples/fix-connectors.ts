import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent()
  await agent.connect()
  console.log('Connected')

  const nodes = await agent.findNodes({ type: 'CONNECTOR' })
  console.log('Found', nodes.length, 'connectors')

  for (const node of nodes) {
    if (node.connectorLineType === 'CURVED') {
      console.log('Fixing:', node.id, node.characters || '(no label)')
      await agent.setProperty(node.id, 'connectorLineType', 'ELBOWED')
    }
  }

  console.log('Done')
  agent.disconnect()
}

main().catch(console.error)
