import { FigmaAgent } from '../server/agent-client.js'

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

function isWhiteish(r: number, g: number, b: number): boolean {
  return r > 0.99 && g > 0.99 && b > 0.99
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

  console.log('=== PART 1: All variables — scanning for white/inverse/FFFFFF ===\n')
  const varsResult = await agent.send('FIND_VARIABLES', {})
  const allVars: any[] = Array.isArray(varsResult) ? varsResult : Object.values(varsResult)
  console.log(`Total variables: ${allVars.length}\n`)

  const whiteVars: any[] = []
  for (const v of allVars) {
    const name = (v.name || '').toLowerCase()
    const nameMatch = name.includes('white') || name.includes('inverse')

    let valueMatch = false
    if (v.valuesByMode) {
      for (const mode of Object.values(v.valuesByMode) as any[]) {
        if (mode && typeof mode === 'object' && 'r' in mode) {
          const hex = rgbToHex(mode.r, mode.g, mode.b)
          if (hex === '#FFFFFF' || isWhiteish(mode.r, mode.g, mode.b)) {
            valueMatch = true
          }
        }
      }
    }

    if (nameMatch || valueMatch) {
      whiteVars.push(v)
    }
  }

  if (whiteVars.length > 0) {
    console.log(`Found ${whiteVars.length} white/inverse/FFFFFF variables:`)
    for (const v of whiteVars) {
      const modeVals = Object.entries(v.valuesByMode || {}).map(([modeId, val]: [string, any]) => {
        if (val && typeof val === 'object' && 'r' in val) {
          return `${modeId}=${rgbToHex(val.r, val.g, val.b)}`
        }
        return `${modeId}=${JSON.stringify(val)}`
      }).join(', ')
      console.log(`  "${v.name}" (${v.id}) [${v.collection || v.resolvedType}] => ${modeVals}`)
    }
  } else {
    console.log('NO variables with white/inverse names or #FFFFFF values found.')
  }

  console.log('\n--- Full variable list for reference ---')
  for (const v of allVars) {
    if (v.resolvedType === 'COLOR' && v.valuesByMode) {
      const modeVals = Object.entries(v.valuesByMode).map(([modeId, val]: [string, any]) => {
        if (val && typeof val === 'object' && 'r' in val) {
          return rgbToHex(val.r, val.g, val.b)
        }
        if (val && typeof val === 'object' && 'id' in val) {
          return `alias->${val.id}`
        }
        return JSON.stringify(val)
      }).join(', ')
      console.log(`  [${v.collection || 'COLOR'}] "${v.name}" (${v.id}) = ${modeVals}`)
    } else {
      const modeVals = Object.values(v.valuesByMode || {}).join(', ')
      console.log(`  [${v.collection || v.resolvedType}] "${v.name}" (${v.id}) = ${modeVals}`)
    }
  }

  console.log('\n=== PART 2: Primary Button (16:177) — Icon=Left variant at depth 3 ===\n')

  const componentSet = await agent.getNode('16:177', 1)
  const iconLeftDefault = componentSet.children?.find((c: any) =>
    c.name === 'State=Default, Icon=Left'
  )

  if (iconLeftDefault) {
    const tree = await agent.getNode(iconLeftDefault.id, 3)
    printNodeTree(tree)
  }

  console.log('\n=== PART 2b: Primary Button — Icon=Both variant at depth 3 ===\n')
  const iconBothDefault = componentSet.children?.find((c: any) =>
    c.name === 'State=Default, Icon=Both'
  )

  if (iconBothDefault) {
    const tree = await agent.getNode(iconBothDefault.id, 3)
    printNodeTree(tree)
  }

  agent.disconnect()
}

main().catch((err) => {
  console.error('Error:', err)
  process.exit(1)
})
