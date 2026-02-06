import { FigmaAgent } from '../server/agent-client.js'

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

function printNodeTree(node: any, indent = 0): void {
  const prefix = '  '.repeat(indent)
  const fills = (node.fills || [])
    .filter((f: any) => f.type === 'SOLID' && f.visible !== false)
    .map((f: any) => {
      const hex = rgbToHex(f.color.r, f.color.g, f.color.b)
      return `fill=${hex}`
    })
    .join(', ')

  const bv = node.boundVariables || {}
  const fillBindings = bv.fills
    ? bv.fills.map((b: any) => `bound=${b.id}`).join(', ')
    : ''

  const info = [fills, fillBindings].filter(Boolean).join(' | ')
  console.log(`${prefix}[${node.type}] "${node.name}" (${node.id})${info ? ` -- ${info}` : ''}`)

  if (node.children) {
    for (const child of node.children) {
      printNodeTree(child, indent + 1)
    }
  }
}

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()

  console.log('=== PART 1: All variables via FIND_VARIABLES ===\n')
  const varsResult = await agent.send('FIND_VARIABLES', {})
  console.log('FIND_VARIABLES raw keys:', Object.keys(varsResult))
  console.log('FIND_VARIABLES raw result (first 3000 chars):', JSON.stringify(varsResult).substring(0, 3000))

  console.log('\n=== PART 1b: Trying GET_VARIABLES ===\n')
  try {
    const getVarsResult = await agent.send('GET_VARIABLES', {})
    console.log('GET_VARIABLES raw keys:', Object.keys(getVarsResult))
    console.log('GET_VARIABLES raw (first 3000 chars):', JSON.stringify(getVarsResult).substring(0, 3000))
  } catch (e: any) {
    console.log('GET_VARIABLES error:', e.message)
  }

  console.log('\n=== PART 2: Component set 16:177 — all variants ===\n')
  const componentSet = await agent.getNode('16:177', 1)
  if (componentSet.children) {
    for (const child of componentSet.children) {
      console.log(`  "${child.name}" (${child.id}) [${child.type}]`)
    }
  }

  const iconVariant = componentSet.children?.find((c: any) =>
    c.name.includes('Icon=Left') || c.name.includes('Icon=Right')
  )

  if (iconVariant) {
    console.log(`\nDrilling into variant: "${iconVariant.name}" (${iconVariant.id}) at depth 3\n`)
    const tree = await agent.getNode(iconVariant.id, 3)
    printNodeTree(tree)
  } else {
    console.log('\nNo Icon=Left/Right variant found. Trying first variant at depth 3 anyway.')
    const first = componentSet.children?.[0]
    if (first) {
      const tree = await agent.getNode(first.id, 3)
      printNodeTree(tree)
    }
  }

  agent.disconnect()
}

main().catch((err) => {
  console.error('Error:', err)
  process.exit(1)
})
