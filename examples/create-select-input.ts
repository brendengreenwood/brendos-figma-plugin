import { FigmaAgent } from '../server/agent-client.js'

interface SelectVariant {
  stateName: string
  textContent: string
  textFillR: number
  textFillG: number
  textFillB: number
  strokeR: number
  strokeG: number
  strokeB: number
  chevronR: number
  chevronG: number
  chevronB: number
  opacity: number
}

const VARIANTS: SelectVariant[] = [
  {
    stateName: 'Default',
    textContent: 'Select option...',
    textFillR: 0.42, textFillG: 0.447, textFillB: 0.502,
    strokeR: 0.216, strokeG: 0.255, strokeB: 0.318,
    chevronR: 0.42, chevronG: 0.447, chevronB: 0.502,
    opacity: 1,
  },
  {
    stateName: 'Focused',
    textContent: 'Selected value',
    textFillR: 0.976, textFillG: 0.98, textFillB: 0.984,
    strokeR: 0.231, strokeG: 0.51, strokeB: 0.965,
    chevronR: 0.231, chevronG: 0.51, chevronB: 0.965,
    opacity: 1,
  },
  {
    stateName: 'Error',
    textContent: 'Selected value',
    textFillR: 0.976, textFillG: 0.98, textFillB: 0.984,
    strokeR: 0.937, strokeG: 0.267, strokeB: 0.267,
    chevronR: 0.937, chevronG: 0.267, chevronB: 0.267,
    opacity: 1,
  },
  {
    stateName: 'Disabled',
    textContent: 'Select option...',
    textFillR: 0.294, textFillG: 0.333, textFillB: 0.388,
    strokeR: 0.216, strokeG: 0.255, strokeB: 0.318,
    chevronR: 0.294, chevronG: 0.333, chevronB: 0.388,
    opacity: 0.5,
  },
]

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()

  const inputSets = await agent.findNodes({ name: 'Atoms / Input' })
  const inputSet = inputSets.find((n: any) => n.type === 'COMPONENT_SET')
  const baseX = inputSet ? Math.round(inputSet.x) : 2000
  const baseY = inputSet ? Math.round(inputSet.y + inputSet.height + 40) : 800

  console.log(`Placing Select at x=${baseX}, y=${baseY}`)

  const componentIds: string[] = []

  for (let i = 0; i < VARIANTS.length; i++) {
    const v = VARIANTS[i]
    const variantX = baseX + i * 260

    // Create component directly
    const compId = await agent.send('CREATE_COMPONENT', {
      name: `State=${v.stateName}`,
      x: variantX,
      y: baseY,
      width: 240,
      height: 40,
    })

    // Style: bg/secondary fill, border stroke, radius 8
    await agent.send('SET_FILLS', {
      nodeId: compId,
      fills: [{ type: 'SOLID', color: { r: 0.067, g: 0.094, b: 0.153 } }],
    })
    await agent.send('SET_STROKES', {
      nodeId: compId,
      strokes: [{ type: 'SOLID', color: { r: v.strokeR, g: v.strokeG, b: v.strokeB } }],
      strokeWeight: 1,
      strokeAlign: 'INSIDE',
    })
    await agent.send('SET_CORNER_RADIUS', { nodeId: compId, radius: 8 })

    // Auto-layout: horizontal, space-between
    await agent.createAutoLayout(compId, 'HORIZONTAL', 8, {
      top: 0, right: 12, bottom: 0, left: 12,
    })
    await agent.send('SET_LAYOUT_ALIGN', {
      nodeId: compId,
      primaryAxisAlignItems: 'SPACE_BETWEEN',
      counterAxisAlignItems: 'CENTER',
      primaryAxisSizingMode: 'FIXED',
      counterAxisSizingMode: 'FIXED',
    })

    if (v.opacity < 1) {
      await agent.send('SET_OPACITY', { nodeId: compId, opacity: v.opacity })
    }

    // Text label
    const textId = await agent.send('CREATE_TEXT', {
      text: v.textContent,
      x: 0, y: 0,
      fontSize: 14,
      fontFamily: 'IBM Plex Sans',
      fontWeight: 'Regular',
      parentId: compId,
    })
    await agent.send('SET_FILLS', {
      nodeId: textId,
      fills: [{ type: 'SOLID', color: { r: v.textFillR, g: v.textFillG, b: v.textFillB } }],
    })
    await agent.send('SET_LAYOUT_ALIGN', {
      nodeId: textId,
      layoutGrow: 1,
    })

    // Chevron — two small rotated rectangles forming a downward V
    const chevronFrame = await agent.send('CREATE_FRAME', {
      name: 'Chevron',
      x: 0, y: 0,
      width: 10,
      height: 6,
      parentId: compId,
    })
    await agent.send('SET_FILLS', {
      nodeId: chevronFrame,
      fills: [],
    })

    const leftArm = await agent.send('CREATE_RECTANGLE', {
      name: 'Left',
      x: 0, y: 0,
      width: 6, height: 1.5,
      parentId: chevronFrame,
    })
    await agent.send('SET_FILLS', {
      nodeId: leftArm,
      fills: [{ type: 'SOLID', color: { r: v.chevronR, g: v.chevronG, b: v.chevronB } }],
    })
    await agent.send('SET_CORNER_RADIUS', { nodeId: leftArm, radius: 1 })
    await agent.send('SET_PROPERTY', { nodeId: leftArm, property: 'rotation', value: -45 })

    const rightArm = await agent.send('CREATE_RECTANGLE', {
      name: 'Right',
      x: 4.5, y: 0,
      width: 6, height: 1.5,
      parentId: chevronFrame,
    })
    await agent.send('SET_FILLS', {
      nodeId: rightArm,
      fills: [{ type: 'SOLID', color: { r: v.chevronR, g: v.chevronG, b: v.chevronB } }],
    })
    await agent.send('SET_CORNER_RADIUS', { nodeId: rightArm, radius: 1 })
    await agent.send('SET_PROPERTY', { nodeId: rightArm, property: 'rotation', value: 45 })

    componentIds.push(compId)
    console.log(`Created State=${v.stateName}: ${compId}`)
  }

  // Combine as variant Component Set
  const setId = await agent.send('COMBINE_AS_VARIANTS', {
    componentIds,
    name: 'Atoms / Select',
  })
  console.log(`Component Set created: ${setId}`)

  // Bind radius variable to component set wrapper
  for (const corner of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) {
    await agent.send('BIND_VARIABLE', {
      nodeId: setId,
      field: corner,
      variableId: 'VariableID:5:479', // radius/md = 8
    })
  }

  await agent.zoomTo([setId])
  await agent.notify('Select input created with 4 state variants!')
  agent.disconnect()
}

main().catch(console.error)
