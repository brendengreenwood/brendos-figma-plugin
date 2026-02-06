import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — inspecting select chevron instances\n')

  const variants = ['8:114', '8:119', '8:124', '8:129']

  for (const vid of variants) {
    const detail = await agent.getNode(vid, 4) as any
    console.log(`\n${detail.name} (${detail.id})`)

    for (const child of detail.children || []) {
      if (child.type === 'INSTANCE') {
        console.log(`  Instance: ${child.name} (${child.id}) ${child.width}x${child.height}`)
        console.log(`  Fills: ${JSON.stringify(child.fills)}`)
        console.log(`  BoundVars: ${JSON.stringify(child.boundVariables || {})}`)
        // Check children of the instance (the SVG paths)
        for (const sub of child.children || []) {
          console.log(`    └─ ${sub.type}: "${sub.name}" (${sub.id})`)
          console.log(`       Fills: ${JSON.stringify(sub.fills)}`)
          console.log(`       BoundVars: ${JSON.stringify(sub.boundVariables || {})}`)
          for (const subsub of sub.children || []) {
            console.log(`       └─ ${subsub.type}: "${subsub.name}" (${subsub.id})`)
            console.log(`          Fills: ${JSON.stringify(subsub.fills)}`)
          }
        }
      }
    }
  }

  // Also check what the original chevron colors were per state
  console.log('\n=== Expected colors per state ===')
  console.log('Default:  text/muted  (#6B7280)')
  console.log('Focused:  accent/default (#3B82F6)')
  console.log('Error:    status/error (#EF4444)')
  console.log('Disabled: text/muted at 0.5 opacity (#4B5563)')

  agent.disconnect()
}

main().catch(console.error)
