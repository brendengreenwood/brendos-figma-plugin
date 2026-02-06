import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — auditing typography variables and bindings\n')

  const allVars = await agent.send('FIND_VARIABLES', {})
  const floatVars = allVars.filter((v: any) => v.resolvedType === 'FLOAT')
  console.log('Existing FLOAT variables:')
  for (const v of floatVars) console.log(`  ${v.name} (${v.id})`)

  // Check all text nodes in components for font sizes and bindings
  const sets = await agent.findNodes({ type: 'COMPONENT_SET' })
  const standalones = ['5:524', '5:530', '5:545']

  const fontSizes = new Map<number, string[]>()

  async function checkTextNodes(nodeId: string, path: string): Promise<void> {
    const node = await agent.getNode(nodeId, 5) as any
    walkNode(node, path)
  }

  function walkNode(node: any, path: string): void {
    if (node.type === 'TEXT') {
      const bv = node.boundVariables || {}
      const hasFontSizeBinding = !!bv.fontSize
      const size = node.fontSize || '?'
      const label = `${path} > ${node.name} (${node.id}): ${size}px`
      if (!hasFontSizeBinding) {
        console.log(`  UNBOUND: ${label}`)
      }
      const key = typeof size === 'number' ? size : 0
      if (!fontSizes.has(key)) fontSizes.set(key, [])
      fontSizes.get(key)!.push(node.id)
    }
    for (const child of node.children || []) {
      walkNode(child, `${path} > ${child.name}`)
    }
  }

  for (const set of sets) {
    console.log(`\n--- ${set.name} ---`)
    const setNode = await agent.getNode(set.id, 2)
    const defaultVariant = (setNode.children || [])[0]
    if (defaultVariant) await checkTextNodes(defaultVariant.id, defaultVariant.name)
  }

  for (const sid of standalones) {
    try {
      const node = await agent.getNode(sid, 1) as any
      console.log(`\n--- ${node.name} ---`)
      await checkTextNodes(sid, node.name)
    } catch {}
  }

  console.log('\n=== Font size summary ===')
  for (const [size, ids] of [...fontSizes.entries()].sort((a, b) => a[0] - b[0])) {
    console.log(`  ${size}px: ${ids.length} text nodes`)
  }

  agent.disconnect()
}

main().catch(console.error)
