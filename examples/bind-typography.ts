import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — creating typography variables and binding font sizes\n')

  // Step 1: Create Typography variable collection
  // Type scale: xs=11, sm=12, base=14, lg=16, xl=20, 2xl=24
  const collectionId = await agent.send('CREATE_VARIABLE_COLLECTION', {
    name: 'Typography',
    variables: [
      { name: 'fontSize/xs', type: 'FLOAT', value: 11 },
      { name: 'fontSize/sm', type: 'FLOAT', value: 12 },
      { name: 'fontSize/base', type: 'FLOAT', value: 14 },
      { name: 'fontSize/lg', type: 'FLOAT', value: 16 },
      { name: 'fontSize/xl', type: 'FLOAT', value: 20 },
      { name: 'fontSize/2xl', type: 'FLOAT', value: 24 },
    ],
  })
  console.log(`Created Typography collection: ${collectionId}`)

  // Reload variables to get IDs
  const allVars = await agent.send('FIND_VARIABLES', {})
  const varMap = new Map<string, string>()
  for (const v of allVars) varMap.set(v.name, v.id)

  console.log('\nTypography variables:')
  for (const name of ['fontSize/xs', 'fontSize/sm', 'fontSize/base', 'fontSize/lg', 'fontSize/xl', 'fontSize/2xl']) {
    console.log(`  ${name} = ${varMap.get(name) || 'NOT FOUND'}`)
  }

  // Step 2: Map current font sizes to variables
  // 11px → fontSize/xs (status bar)
  // 12px → fontSize/sm (badge, nav icon, card meta)
  // 13px → fontSize/sm (code block, window chrome, card address — snap to 12)
  // 14px → fontSize/base (buttons, input, select, nav label)
  // 16px → fontSize/lg (card title)
  const FONT_SIZE_MAP: Record<number, string> = {
    11: 'fontSize/xs',
    12: 'fontSize/sm',
    13: 'fontSize/sm',
    14: 'fontSize/base',
    16: 'fontSize/lg',
  }

  // Step 3: Walk all components and bind every text node
  const sets = await agent.findNodes({ type: 'COMPONENT_SET' })
  const standalones = ['5:524', '5:530', '5:545']

  let bound = 0
  let failed = 0

  async function bindTextNodes(nodeId: string): Promise<void> {
    const node = await agent.getNode(nodeId, 5) as any
    await walkAndBind(node)
  }

  async function walkAndBind(node: any): Promise<void> {
    if (node.type === 'TEXT' && typeof node.fontSize === 'number') {
      const bv = node.boundVariables || {}
      if (!bv.fontSize) {
        const varName = FONT_SIZE_MAP[node.fontSize]
        if (varName) {
          const vid = varMap.get(varName)
          if (vid) {
            try {
              await agent.send('BIND_VARIABLE', { nodeId: node.id, field: 'fontSize', variableId: vid })
              bound++
              console.log(`  ${node.id} (${node.fontSize}px) → ${varName}`)
            } catch (e: any) {
              console.log(`  FAIL ${node.id}: ${e.message}`)
              failed++
            }
          }
        } else {
          console.log(`  SKIP ${node.id}: no mapping for ${node.fontSize}px`)
        }
      }
    }
    for (const child of node.children || []) {
      await walkAndBind(child)
    }
  }

  // Bind across ALL variants (not just defaults)
  for (const set of sets) {
    console.log(`\n--- ${set.name} ---`)
    const setNode = await agent.getNode(set.id, 2)
    for (const variant of (setNode.children || [])) {
      await bindTextNodes(variant.id)
    }
  }

  for (const sid of standalones) {
    try {
      const node = await agent.getNode(sid, 1) as any
      console.log(`\n--- ${node.name} ---`)
      await bindTextNodes(sid)
    } catch {}
  }

  console.log(`\n\nBound: ${bound}, Failed: ${failed}`)
  await agent.notify(`Typography: ${bound} font sizes bound to variables!`)
  console.log('Done!')
  agent.disconnect()
}

main().catch(console.error)
