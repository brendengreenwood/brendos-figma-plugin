import { FigmaAgent } from '../server/agent-client.js'

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

function checkNode(node: any, path: string, issues: string[]): void {
  const bv = node.boundVariables || {}

  if (node.fills && node.fills.length > 0) {
    const hasFillBinding = bv.fills && bv.fills.length > 0
    for (const fill of node.fills) {
      if (fill.type === 'SOLID' && fill.visible !== false && fill.color) {
        const hex = rgbToHex(fill.color.r, fill.color.g, fill.color.b)
        if (!hasFillBinding) {
          issues.push(`  FILL  ${hex}  ${path} (${node.id})`)
        }
      }
    }
  }

  if (node.strokes && node.strokes.length > 0) {
    const hasStrokeBinding = bv.strokes && bv.strokes.length > 0
    for (const stroke of node.strokes) {
      if (stroke.type === 'SOLID' && stroke.visible !== false && stroke.color) {
        const hex = rgbToHex(stroke.color.r, stroke.color.g, stroke.color.b)
        if (!hasStrokeBinding) {
          issues.push(`  STROKE ${hex}  ${path} (${node.id})`)
        }
      }
    }
  }

  for (const child of node.children || []) {
    checkNode(child, `${path} > ${child.name}`, issues)
  }
}

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — full color binding audit\n')

  const sets = await agent.findNodes({ type: 'COMPONENT_SET' })

  for (const set of sets) {
    const setNode = await agent.getNode(set.id, 2)
    const issues: string[] = []

    for (const variant of setNode.children || []) {
      const detail = await agent.getNode(variant.id, 5)
      checkNode(detail, variant.name, issues)
    }

    if (issues.length > 0) {
      console.log(`--- ${set.name} (${issues.length} unbound) ---`)
      for (const issue of issues) console.log(issue)
      console.log('')
    } else {
      console.log(`--- ${set.name} --- ALL BOUND`)
    }
  }

  // Standalone components
  const standalones = ['5:524', '5:530', '5:545']
  for (const sid of standalones) {
    try {
      const node = await agent.getNode(sid, 5)
      const issues: string[] = []
      checkNode(node, node.name, issues)
      if (issues.length > 0) {
        console.log(`--- ${node.name} (${issues.length} unbound) ---`)
        for (const issue of issues) console.log(issue)
        console.log('')
      } else {
        console.log(`--- ${node.name} --- ALL BOUND`)
      }
    } catch {}
  }

  console.log('\nDone!')
  agent.disconnect()
}

main().catch(console.error)
