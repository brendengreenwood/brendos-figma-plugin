import { FigmaAgent } from '../server/agent-client.js'

interface ButtonState {
  state: string
  fillColor: string
  fillVar: string
  strokeColor?: string
  strokeVar?: string
  textColor: string
  opacity: number
  focusRing?: boolean
  loadingSpinner?: boolean
}

const PRIMARY_STATES: ButtonState[] = [
  { state: 'Default',  fillColor: '#3B82F6', fillVar: 'accent/default', textColor: '#FFFFFF', opacity: 1 },
  { state: 'Hover',    fillColor: '#2563EB', fillVar: 'accent/hover',   textColor: '#FFFFFF', opacity: 1 },
  { state: 'Active',   fillColor: '#1D4ED8', fillVar: 'blue-700',       textColor: '#FFFFFF', opacity: 1 },
  { state: 'Focus',    fillColor: '#3B82F6', fillVar: 'accent/default', textColor: '#FFFFFF', opacity: 1, focusRing: true },
  { state: 'Disabled', fillColor: '#3B82F6', fillVar: 'accent/default', textColor: '#FFFFFF', opacity: 0.4 },
  { state: 'Loading',  fillColor: '#3B82F6', fillVar: 'accent/default', textColor: '#FFFFFF', opacity: 1, loadingSpinner: true },
]

const SECONDARY_STATES: ButtonState[] = [
  { state: 'Default',  fillColor: '#1F2937', fillVar: 'bg/tertiary',  strokeColor: '#374151', strokeVar: 'border/strong', textColor: '#F9FAFB', opacity: 1 },
  { state: 'Hover',    fillColor: '#374151', fillVar: 'border/strong', strokeColor: '#374151', strokeVar: 'border/strong', textColor: '#F9FAFB', opacity: 1 },
  { state: 'Active',   fillColor: '#111827', fillVar: 'bg/secondary',  strokeColor: '#374151', strokeVar: 'border/strong', textColor: '#F9FAFB', opacity: 1 },
  { state: 'Focus',    fillColor: '#1F2937', fillVar: 'bg/tertiary',  strokeColor: '#3B82F6', strokeVar: 'accent/default', textColor: '#F9FAFB', opacity: 1, focusRing: true },
  { state: 'Disabled', fillColor: '#1F2937', fillVar: 'bg/tertiary',  strokeColor: '#374151', strokeVar: 'border/strong', textColor: '#F9FAFB', opacity: 0.4 },
  { state: 'Loading',  fillColor: '#1F2937', fillVar: 'bg/tertiary',  strokeColor: '#374151', strokeVar: 'border/strong', textColor: '#F9FAFB', opacity: 1, loadingSpinner: true },
]

const GHOST_STATES: ButtonState[] = [
  { state: 'Default',  fillColor: '',        fillVar: '',             textColor: '#9CA3AF', opacity: 1 },
  { state: 'Hover',    fillColor: '#1F2937', fillVar: 'bg/tertiary', textColor: '#F9FAFB', opacity: 1 },
  { state: 'Active',   fillColor: '#111827', fillVar: 'bg/secondary', textColor: '#F9FAFB', opacity: 1 },
  { state: 'Focus',    fillColor: '',        fillVar: '',             textColor: '#9CA3AF', opacity: 1, focusRing: true },
  { state: 'Disabled', fillColor: '',        fillVar: '',             textColor: '#9CA3AF', opacity: 0.4 },
  { state: 'Loading',  fillColor: '',        fillVar: '',             textColor: '#9CA3AF', opacity: 1, loadingSpinner: true },
]

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()
  console.log('Connected')

  const allVars = await agent.send('FIND_VARIABLES', {})
  const varByName = new Map<string, string>()
  for (const v of allVars) varByName.set(v.name, v.id)

  async function bind(nodeId: string, field: string, varName: string): Promise<void> {
    const vid = varByName.get(varName)
    if (!vid) return
    try { await agent.send('BIND_VARIABLE', { nodeId, field, variableId: vid }) } catch {}
  }

  async function bindFill(nodeId: string, varName: string): Promise<void> {
    await bind(nodeId, 'fill', varName)
  }

  async function bindStroke(nodeId: string, varName: string): Promise<void> {
    await bind(nodeId, 'stroke', varName)
  }

  async function bindAllCorners(nodeId: string, varName: string): Promise<void> {
    for (const c of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) {
      await bind(nodeId, c, varName)
    }
  }

  // ── Delete existing button components ──
  console.log('Cleaning up old button components...')
  const oldButtons = await agent.findNodes({ name: 'Button*' })
  for (const n of oldButtons) {
    try { await agent.deleteNode(n.id) } catch {}
  }

  // Delete old "Buttons" label text nodes
  const oldLabels = await agent.findNodes({ name: 'Buttons' })
  for (const n of oldLabels) {
    if (n.type === 'TEXT') {
      try { await agent.deleteNode(n.id) } catch {}
    }
  }

  // ── Find component library section start Y ──
  const sectionNodes = await agent.findNodes({ name: '07 / Component Library' })
  let startY = 2960
  if (sectionNodes.length > 0) {
    startY = sectionNodes[0].y + 80
  }

  let cursorY = startY

  // ════════════════════════════════════════
  // SECTION: Buttons
  // ════════════════════════════════════════
  const sectionFrame = await agent.createFrame({ name: 'Button Components', x: 0, y: cursorY, width: 1400, height: 40 })
  await agent.setFills(sectionFrame, [{ color: '#111827' }])
  await bindFill(sectionFrame, 'bg/secondary')
  await agent.setCornerRadius(sectionFrame, 4)
  await agent.createText({ text: 'BUTTONS', x: 16, y: 10, fontSize: 14, fontFamily: 'IBM Plex Mono', fontWeight: 'Medium', fills: [{ color: '#3B82F6' }], parentId: sectionFrame })
  await agent.createText({ text: '3 types \u00D7 6 states = 18 variants', x: 140, y: 12, fontSize: 12, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#6B7280' }], parentId: sectionFrame })
  cursorY += 56

  // State column headers
  const stateNames = ['Default', 'Hover', 'Active', 'Focus', 'Disabled', 'Loading']
  const colWidth = 200
  const colGap = 20
  for (let i = 0; i < stateNames.length; i++) {
    await agent.createText({
      text: stateNames[i],
      x: 120 + i * (colWidth + colGap),
      y: cursorY,
      fontSize: 11,
      fontFamily: 'IBM Plex Mono',
      fontWeight: 'Regular',
      fills: [{ color: '#6B7280' }],
    })
  }
  cursorY += 24

  async function createButtonVariant(
    typeName: string,
    state: ButtonState,
    x: number,
    y: number
  ): Promise<string> {
    const variantName = `State=${state.state}`
    const comp = await agent.createComponent({ name: variantName, x, y, width: colWidth, height: 44 })

    if (state.fillColor) {
      await agent.setFills(comp, [{ color: state.fillColor }])
      if (state.fillVar) await bindFill(comp, state.fillVar)
    } else {
      await agent.setFills(comp, [])
    }

    await agent.setCornerRadius(comp, 8)
    await bindAllCorners(comp, 'radius/md')

    if (state.strokeColor) {
      await agent.setStrokes(comp, [{ color: state.strokeColor }], 1)
      if (state.strokeVar) await bindStroke(comp, state.strokeVar)
    }

    // Focus ring: 2px accent stroke outside
    if (state.focusRing) {
      await agent.setStrokes(comp, [{ color: '#3B82F6' }], 2, 'OUTSIDE')
      await bindStroke(comp, 'accent/default')
    }

    if (state.opacity < 1) {
      await agent.send('SET_OPACITY', { nodeId: comp, opacity: state.opacity })
    }

    const labelText = state.loadingSpinner ? '\u25CB  Loading...' : 'Button Label'
    const textId = await agent.createText({
      text: labelText,
      x: 0,
      y: 0,
      fontSize: 14,
      fontFamily: 'IBM Plex Sans',
      fontWeight: 'Medium',
      fills: [{ color: state.textColor }],
      parentId: comp,
    })

    await agent.createAutoLayout(comp, 'HORIZONTAL', 8, { top: 12, right: 24, bottom: 12, left: 24 })
    await agent.send('SET_LAYOUT_ALIGN', {
      nodeId: comp,
      primaryAxisAlignItems: 'CENTER',
      counterAxisAlignItems: 'CENTER',
    })

    return comp
  }

  const buttonConfigs: { label: string; states: ButtonState[] }[] = [
    { label: 'Primary',   states: PRIMARY_STATES },
    { label: 'Secondary', states: SECONDARY_STATES },
    { label: 'Ghost',     states: GHOST_STATES },
  ]

  for (const config of buttonConfigs) {
    // Row label
    await agent.createText({
      text: config.label,
      x: 0,
      y: cursorY + 12,
      fontSize: 14,
      fontFamily: 'IBM Plex Sans',
      fontWeight: 'Medium',
      fills: [{ color: '#F9FAFB' }],
    })

    const variantIds: string[] = []
    for (let i = 0; i < config.states.length; i++) {
      const x = 120 + i * (colWidth + colGap)
      const id = await createButtonVariant(config.label, config.states[i], x, cursorY)
      variantIds.push(id)
    }

    // Combine into a Component Set
    try {
      const setId = await agent.send('COMBINE_AS_VARIANTS', {
        componentIds: variantIds,
        name: `Button / ${config.label}`,
      })
      console.log(`Created Component Set: Button / ${config.label} (${setId})`)
    } catch (e: any) {
      console.log(`Warning: Could not combine as variants for ${config.label}: ${e.message}`)
    }

    cursorY += 80
  }

  console.log('\nAll button variants created!')
  cursorY += 20

  // ════════════════════════════════════════
  // Move remaining components below buttons
  // ════════════════════════════════════════
  // Find the existing component groups and adjust their positions
  const existingComponents = [
    'Status Badges', 'Badge*',
    'Nav Items', 'Nav Item*',
    'Input Fields', 'Input*',
    'Contract Card',
    'Window Chrome',
    'Code Block',
    'Status Bar',
  ]

  // We won't reposition everything - the buttons just replaced their old position
  // and other components stay where they are

  const page = await agent.getPage(0)
  await agent.zoomTo(page.map((n: any) => n.id))
  await agent.notify('Button variants created: 3 types \u00D7 6 states = 18 variants!')
  console.log('Done!')
  agent.disconnect()
}

main().catch(console.error)
