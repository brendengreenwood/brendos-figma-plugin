import { FigmaAgent } from '../server/agent-client.js'

function rgbaToHex(c: { r: number; g: number; b: number }): string {
  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0')
  return `#${toHex(c.r)}${toHex(c.g)}${toHex(c.b)}`.toUpperCase()
}

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()
  console.log('Connected')

  // Step 1: Get all variables and build hex -> variableId lookup
  const allVars = await agent.send('FIND_VARIABLES', {})
  console.log(`Found ${allVars.length} variables total`)

  const colorMap = new Map<string, { id: string; name: string }>()
  const floatMap = new Map<number, { id: string; name: string }>()

  for (const v of allVars) {
    if (v.resolvedType === 'COLOR') {
      const modeId = Object.keys(v.valuesByMode)[0]
      const color = v.valuesByMode[modeId]
      if (color && typeof color.r === 'number') {
        const hex = rgbaToHex(color)
        colorMap.set(hex, { id: v.id, name: v.name })
      }
    }
    if (v.resolvedType === 'FLOAT') {
      const modeId = Object.keys(v.valuesByMode)[0]
      const val = v.valuesByMode[modeId]
      if (typeof val === 'number') {
        floatMap.set(val, { id: v.id, name: v.name })
      }
    }
  }
  console.log(`Color lookup: ${colorMap.size} hex values`)
  console.log(`Float lookup: ${floatMap.size} values`)

  // Step 2: Walk all nodes on the page recursively
  const page = await agent.getPage(20)

  let bindCount = 0
  let nodeCount = 0

  async function processNode(node: any, depth: number): Promise<void> {
    nodeCount++

    // Bind fills
    if (node.fills && node.fills.length > 0) {
      const fill = node.fills[0]
      if (fill.type === 'SOLID' && fill.color) {
        const hex = rgbaToHex(fill.color)
        const match = colorMap.get(hex)
        if (match) {
          try {
            await agent.send('BIND_VARIABLE', {
              nodeId: node.id,
              field: 'fill',
              variableId: match.id,
            })
            bindCount++
          } catch (e: any) {
            // Some nodes may not support variable binding
          }
        }
      }
    }

    // Bind strokes
    if (node.strokes && node.strokes.length > 0) {
      const stroke = node.strokes[0]
      if (stroke.type === 'SOLID' && stroke.color) {
        const hex = rgbaToHex(stroke.color)
        const match = colorMap.get(hex)
        if (match) {
          try {
            await agent.send('BIND_VARIABLE', {
              nodeId: node.id,
              field: 'stroke',
              variableId: match.id,
            })
            bindCount++
          } catch (e: any) {
            // Skip
          }
        }
      }
    }

    // Bind corner radius
    if (typeof node.cornerRadius === 'number' && node.cornerRadius > 0) {
      const radiusVar = floatMap.get(node.cornerRadius)
      if (radiusVar && radiusVar.name.startsWith('radius/')) {
        try {
          await agent.send('BIND_VARIABLE', {
            nodeId: node.id,
            field: 'topLeftRadius',
            variableId: radiusVar.id,
          })
          await agent.send('BIND_VARIABLE', {
            nodeId: node.id,
            field: 'topRightRadius',
            variableId: radiusVar.id,
          })
          await agent.send('BIND_VARIABLE', {
            nodeId: node.id,
            field: 'bottomLeftRadius',
            variableId: radiusVar.id,
          })
          await agent.send('BIND_VARIABLE', {
            nodeId: node.id,
            field: 'bottomRightRadius',
            variableId: radiusVar.id,
          })
          bindCount += 4
        } catch (e: any) {
          // Skip
        }
      }
    }

    // Recurse into children
    if (node.children) {
      for (const child of node.children) {
        await processNode(child, depth + 1)
      }
    }
  }

  for (const node of page) {
    await processNode(node, 0)
  }

  console.log(`\nProcessed ${nodeCount} nodes`)
  console.log(`Bound ${bindCount} variable references`)
  await agent.notify(`Bound ${bindCount} variables across ${nodeCount} nodes`)
  agent.disconnect()
}

main().catch(console.error)
