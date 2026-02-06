import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()
  console.log('Connected — building Icon Buttons')

  const allVars = await agent.send('FIND_VARIABLES', {})
  const v = new Map<string, string>()
  for (const vr of allVars) v.set(vr.name, vr.id)

  async function bindFill(nodeId: string, varName: string): Promise<void> {
    const vid = v.get(varName)
    if (vid) try { await agent.send('BIND_VARIABLE', { nodeId, field: 'fill', variableId: vid }) } catch {}
  }
  async function bindStroke(nodeId: string, varName: string): Promise<void> {
    const vid = v.get(varName)
    if (vid) try { await agent.send('BIND_VARIABLE', { nodeId, field: 'stroke', variableId: vid }) } catch {}
  }
  async function bindCorners(nodeId: string, varName: string): Promise<void> {
    const vid = v.get(varName)
    if (!vid) return
    for (const c of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) {
      try { await agent.send('BIND_VARIABLE', { nodeId, field: c, variableId: vid }) } catch {}
    }
  }

  // Clean up old icon buttons and emoji icons
  const oldIconBtns = await agent.findNodes({ name: 'Atoms / Button / Icon*' })
  for (const n of oldIconBtns) {
    try { await agent.deleteNode(n.id) } catch {}
  }
  const oldIcons = await agent.findNodes({ name: 'Atoms / Icon*' })
  for (const n of oldIcons) {
    try { await agent.deleteNode(n.id) } catch {}
  }
  // Clean old icon labels
  const oldIconLabels = (await agent.findNodes({ name: 'Icons' })).filter((n: any) => n.type === 'TEXT')
  for (const n of oldIconLabels) {
    try { await agent.deleteNode(n.id) } catch {}
  }
  const oldIconSublabels = (await agent.findNodes({ name: 'Text-based*' })).filter((n: any) => n.type === 'TEXT')
  for (const n of oldIconSublabels) {
    try { await agent.deleteNode(n.id) } catch {}
  }
  console.log('Cleaned up old icons')

  // ── Find placement: in the atoms section, after Input ──
  const page = await agent.getPage(0)
  const inputSet = page.find((n: any) => n.name === 'Atoms / Input' && n.type === 'COMPONENT_SET')
  let y = inputSet ? inputSet.y + inputSet.height + 32 : 3500

  // Section label
  await agent.createText({
    text: 'Icon Buttons',
    x: 0, y,
    fontSize: 14, fontFamily: 'IBM Plex Mono', fontWeight: 'Medium',
    fills: [{ color: '#3B82F6' }],
  })
  await agent.createText({
    text: '6 states, geometric icons from primitives',
    x: 200, y: y + 2,
    fontSize: 12, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular',
    fills: [{ color: '#4B5563' }],
  })
  y += 24

  // Column headers
  const stateNames = ['Default', 'Hover', 'Active', 'Focus', 'Disabled', 'Loading']
  const colWidth = 60
  const colGap = 16
  for (let i = 0; i < stateNames.length; i++) {
    await agent.createText({
      text: stateNames[i],
      x: i * (colWidth + colGap), y,
      fontSize: 11, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular',
      fills: [{ color: '#6B7280' }],
    })
  }
  y += 20

  interface IconButtonState {
    state: string
    fillColor: string
    fillVar: string
    strokeColor?: string
    strokeVar?: string
    iconColor: string
    iconVar: string
    opacity: number
    focusRing?: boolean
    loading?: boolean
  }

  const primaryStates: IconButtonState[] = [
    { state: 'Default',  fillColor: '#3B82F6', fillVar: 'accent/default', iconColor: '#FFFFFF', iconVar: '', opacity: 1 },
    { state: 'Hover',    fillColor: '#2563EB', fillVar: 'accent/hover',   iconColor: '#FFFFFF', iconVar: '', opacity: 1 },
    { state: 'Active',   fillColor: '#1D4ED8', fillVar: 'blue-700',       iconColor: '#FFFFFF', iconVar: '', opacity: 1 },
    { state: 'Focus',    fillColor: '#3B82F6', fillVar: 'accent/default', iconColor: '#FFFFFF', iconVar: '', opacity: 1, focusRing: true },
    { state: 'Disabled', fillColor: '#3B82F6', fillVar: 'accent/default', iconColor: '#FFFFFF', iconVar: '', opacity: 0.4 },
    { state: 'Loading',  fillColor: '#3B82F6', fillVar: 'accent/default', iconColor: '#FFFFFF', iconVar: '', opacity: 1, loading: true },
  ]

  const ghostStates: IconButtonState[] = [
    { state: 'Default',  fillColor: '',        fillVar: '',             iconColor: '#9CA3AF', iconVar: 'text/secondary', opacity: 1 },
    { state: 'Hover',    fillColor: '#1F2937', fillVar: 'bg/tertiary',  iconColor: '#F9FAFB', iconVar: 'text/primary',   opacity: 1 },
    { state: 'Active',   fillColor: '#111827', fillVar: 'bg/secondary', iconColor: '#F9FAFB', iconVar: 'text/primary',   opacity: 1 },
    { state: 'Focus',    fillColor: '',        fillVar: '',             iconColor: '#9CA3AF', iconVar: 'text/secondary', opacity: 1, focusRing: true },
    { state: 'Disabled', fillColor: '',        fillVar: '',             iconColor: '#9CA3AF', iconVar: 'text/secondary', opacity: 0.4 },
    { state: 'Loading',  fillColor: '',        fillVar: '',             iconColor: '#9CA3AF', iconVar: 'text/secondary', opacity: 1, loading: true },
  ]

  async function buildIconShape(parentId: string, iconColor: string, iconVar: string, isLoading: boolean): Promise<void> {
    if (isLoading) {
      // Loading: small circle outline
      const ring = await agent.createEllipse({
        x: 0, y: 0, width: 14, height: 14,
        fills: [],
        parentId,
      })
      await agent.setStrokes(ring, [{ color: iconColor }], 2)
      if (iconVar) await bindStroke(ring, iconVar)
      return
    }

    // Default icon: a "plus" shape from two thin rectangles
    const hBar = await agent.createRectangle({
      x: 0, y: 5, width: 14, height: 4,
      fills: [{ color: iconColor }],
      cornerRadius: 1,
      parentId,
    })
    if (iconVar) await bindFill(hBar, iconVar)

    const vBar = await agent.createRectangle({
      x: 5, y: 0, width: 4, height: 14,
      fills: [{ color: iconColor }],
      cornerRadius: 1,
      parentId,
    })
    if (iconVar) await bindFill(vBar, iconVar)
  }

  async function createIconButtonVariant(
    state: IconButtonState,
    x: number,
    y: number,
  ): Promise<string> {
    const comp = await agent.createComponent({
      name: `State=${state.state}`,
      x, y, width: 40, height: 40,
    })

    if (state.fillColor) {
      await agent.setFills(comp, [{ color: state.fillColor }])
      if (state.fillVar) await bindFill(comp, state.fillVar)
    } else {
      await agent.setFills(comp, [])
    }

    await agent.setCornerRadius(comp, 8)
    await bindCorners(comp, 'radius/md')

    if (state.focusRing) {
      await agent.setStrokes(comp, [{ color: '#3B82F6' }], 2, 'OUTSIDE')
      await bindStroke(comp, 'accent/default')
    }

    if (state.opacity < 1) {
      await agent.send('SET_OPACITY', { nodeId: comp, opacity: state.opacity })
    }

    // Icon container frame (centered inside button)
    const iconFrame = await agent.createFrame({
      name: 'Icon',
      x: 13, y: 13, width: 14, height: 14,
      parentId: comp,
    })
    await agent.setFills(iconFrame, [])
    await agent.send('SET_PROPERTY', { nodeId: iconFrame, property: 'clipsContent', value: false })

    await buildIconShape(iconFrame, state.iconColor, state.iconVar, !!state.loading)

    // Center the icon frame using auto-layout on the component
    await agent.createAutoLayout(comp, 'HORIZONTAL', 0, 0)
    await agent.send('SET_LAYOUT_ALIGN', {
      nodeId: comp,
      primaryAxisAlignItems: 'CENTER',
      counterAxisAlignItems: 'CENTER',
      primaryAxisSizingMode: 'FIXED',
      counterAxisSizingMode: 'FIXED',
    })

    return comp
  }

  // ── Primary Icon Button ──
  const primaryIds: string[] = []
  for (let i = 0; i < primaryStates.length; i++) {
    const x = i * (colWidth + colGap)
    const id = await createIconButtonVariant(primaryStates[i], x, y)
    primaryIds.push(id)
  }
  const primarySetId = await agent.send('COMBINE_AS_VARIANTS', {
    componentIds: primaryIds,
    name: 'Atoms / Button / Icon Primary',
  })
  console.log('Created: Atoms / Button / Icon Primary (' + primarySetId + ')')
  y += 72

  // ── Ghost Icon Button ──
  const ghostIds: string[] = []
  for (let i = 0; i < ghostStates.length; i++) {
    const x = i * (colWidth + colGap)
    const id = await createIconButtonVariant(ghostStates[i], x, y)
    ghostIds.push(id)
  }
  const ghostSetId = await agent.send('COMBINE_AS_VARIANTS', {
    componentIds: ghostIds,
    name: 'Atoms / Button / Icon Ghost',
  })
  console.log('Created: Atoms / Button / Icon Ghost (' + ghostSetId + ')')

  // ── Shift molecules/organisms down if needed ──
  // (they should be below already, no overlap expected)

  const finalPage = await agent.getPage(0)
  await agent.zoomTo(finalPage.map((n: any) => n.id))
  await agent.notify('Icon Buttons: 2 types x 6 states = 12 variants!')
  console.log('\nDone!')
  agent.disconnect()
}

main().catch(console.error)
