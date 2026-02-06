import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 15_000 })
  await agent.connect()
  const vars = await agent.send('FIND_VARIABLES', {})
  const colls = new Map<string, string>()
  for (const v of vars) {
    if (!colls.has(v.collection)) {
      colls.set(v.collection, v.collectionId)
    }
  }
  console.log('Collections:')
  for (const [name, id] of colls) {
    console.log(`  "${name}" => ${id}`)
  }
  agent.disconnect()
}

main().catch(console.error)
