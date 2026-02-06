import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — inspecting Select component\n')

  const setNode = await agent.getNode('8:134', 3)
  console.log(JSON.stringify(setNode, null, 2))

  agent.disconnect()
}

main().catch(console.error)
