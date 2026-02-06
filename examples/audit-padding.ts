import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — auditing padding on all components\n')

  const allVars = await agent.send('FIND_VARIABLES', {})
  const spacingVars = allVars.filter((v: any) => v.name.startsWith('spacing/'))
  console.log('Spacing variables:')
  for (const v of spacingVars) console.log(`  ${v.name} (${v.id})`)

  const sets = await agent.findNodes({ type: 'COMPONENT_SET' })

  for (const set of sets) {
    const setNode = await agent.getNode(set.id, 2)
    const defaultVariant = (setNode.children || [])[0]
    if (!defaultVariant) continue

    const detail = await agent.getNode(defaultVariant.id, 3)
    const d = detail as any

    console.log(`\n${set.name}`)
    console.log(`  variant: ${d.name} (${d.id})`)

    if (d.layoutMode) {
      console.log(`  layout: ${d.layoutMode}`)
      console.log(`  padding: T=${d.paddingTop} R=${d.paddingRight} B=${d.paddingBottom} L=${d.paddingLeft}`)
      console.log(`  gap: ${d.itemSpacing}`)
      const bv = d.boundVariables || {}
      const boundKeys = Object.keys(bv)
      if (boundKeys.length > 0) {
        console.log(`  bound: ${JSON.stringify(bv)}`)
      } else {
        console.log(`  bound: NONE`)
      }
    } else {
      console.log(`  NO AUTO-LAYOUT`)
    }

    // Also check children for nested auto-layout
    for (const child of d.children || []) {
      if (child.layoutMode) {
        console.log(`  └─ ${child.name} (${child.id}): ${child.layoutMode}`)
        console.log(`     padding: T=${child.paddingTop} R=${child.paddingRight} B=${child.paddingBottom} L=${child.paddingLeft}`)
        console.log(`     gap: ${child.itemSpacing}`)
        const cbv = child.boundVariables || {}
        console.log(`     bound: ${Object.keys(cbv).length > 0 ? JSON.stringify(cbv) : 'NONE'}`)
      }
    }
  }

  agent.disconnect()
}

main().catch(console.error)
