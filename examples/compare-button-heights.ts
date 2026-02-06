import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — comparing button heights\n')

  const ids = [
    { name: 'Button / Primary', id: '5:561' },
    { name: 'Button / Secondary', id: '5:575' },
    { name: 'Button / Ghost', id: '5:589' },
    { name: 'Icon Primary', id: '8:48' },
    { name: 'Icon Ghost', id: '8:72' },
  ]

  for (const b of ids) {
    const node = await agent.getNode(b.id, 3) as any
    const iconChild = (node.children || []).find((c: any) => c.type === 'INSTANCE' || c.name === 'Icon')
    console.log(`${b.name}: ${node.width}x${node.height}`)
    console.log(`  padding: T=${node.paddingTop} R=${node.paddingRight} B=${node.paddingBottom} L=${node.paddingLeft}`)
    if (iconChild) {
      console.log(`  icon: ${iconChild.name} ${iconChild.width}x${iconChild.height}`)
    }
  }

  agent.disconnect()
}

main().catch(console.error)
