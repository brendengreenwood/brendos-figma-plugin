import { FigmaAgent } from '../server/agent-client.js'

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
  async function bindFill(nodeId: string, varName: string): Promise<void> { await bind(nodeId, 'fill', varName) }
  async function bindStroke(nodeId: string, varName: string): Promise<void> { await bind(nodeId, 'stroke', varName) }
  async function bindAllCorners(nodeId: string, varName: string): Promise<void> {
    for (const c of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) {
      await bind(nodeId, c, varName)
    }
  }

  // ════════════════════════════════════════
  // 1. BADGES → Component Set with Status=Success|Warning|Error
  // ════════════════════════════════════════
  console.log('\n--- Badges ---')

  // Delete existing badge components
  const oldBadges = await agent.findNodes({ name: 'Badge*' })
  for (const n of oldBadges) {
    try { await agent.deleteNode(n.id) } catch {}
  }
  const oldBadgeLabel = (await agent.findNodes({ name: 'Status Badges' })).filter((n: any) => n.type === 'TEXT')
  for (const n of oldBadgeLabel) {
    try { await agent.deleteNode(n.id) } catch {}
  }

  const badgeY = 3388
  const badgeConfigs = [
    { status: 'Success', dotColor: '#22C55E', dotVar: 'status/success', textColor: '#22C55E' },
    { status: 'Warning', dotColor: '#F59E0B', dotVar: 'status/warning', textColor: '#F59E0B' },
    { status: 'Error',   dotColor: '#EF4444', dotVar: 'status/error',   textColor: '#EF4444' },
  ]

  await agent.createText({ text: 'Status Badges', x: 0, y: badgeY, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }] })

  const badgeIds: string[] = []
  for (let i = 0; i < badgeConfigs.length; i++) {
    const bc = badgeConfigs[i]
    const x = i * 180
    const comp = await agent.createComponent({ name: `Status=${bc.status}`, x, y: badgeY + 28, width: 140, height: 32 })
    await agent.setFills(comp, [{ color: '#111827' }])
    await agent.setCornerRadius(comp, 16)
    await agent.setStrokes(comp, [{ color: '#1F2937' }], 1)
    await bindFill(comp, 'bg/secondary')
    await bindStroke(comp, 'border/default')
    await bindAllCorners(comp, 'radius/full')

    const dot = await agent.createEllipse({ x: 0, y: 0, width: 8, height: 8, fills: [{ color: bc.dotColor }], parentId: comp })
    await bindFill(dot, bc.dotVar)
    const text = await agent.createText({ text: bc.status, x: 0, y: 0, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fills: [{ color: bc.textColor }], parentId: comp })

    await agent.createAutoLayout(comp, 'HORIZONTAL', 6, { top: 8, right: 14, bottom: 8, left: 12 })
    await agent.send('SET_LAYOUT_ALIGN', { nodeId: comp, counterAxisAlignItems: 'CENTER' })

    badgeIds.push(comp)
  }

  const badgeSetId = await agent.send('COMBINE_AS_VARIANTS', { componentIds: badgeIds, name: 'Badge' })
  console.log(`Created: Badge component set (${badgeSetId})`)

  // ════════════════════════════════════════
  // 2. NAV ITEMS → Component Set with State=Default|Active|Hover
  // ════════════════════════════════════════
  console.log('\n--- Nav Items ---')

  const oldNavs = await agent.findNodes({ name: 'Nav Item*' })
  for (const n of oldNavs) {
    try { await agent.deleteNode(n.id) } catch {}
  }
  const oldNavLabel = (await agent.findNodes({ name: 'Nav Items' })).filter((n: any) => n.type === 'TEXT')
  for (const n of oldNavLabel) {
    try { await agent.deleteNode(n.id) } catch {}
  }

  const navY = 3520

  await agent.createText({ text: 'Nav Items', x: 0, y: navY, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }] })

  const navStates = [
    { state: 'Default', fillColor: '',        fillVar: '',            dotChar: '\u25CB', dotColor: '#6B7280', textColor: '#9CA3AF', textWeight: 'Regular' },
    { state: 'Hover',   fillColor: '#1F2937', fillVar: 'bg/tertiary', dotChar: '\u25CB', dotColor: '#9CA3AF', textColor: '#F9FAFB', textWeight: 'Regular' },
    { state: 'Active',  fillColor: '#1F2937', fillVar: 'bg/tertiary', dotChar: '\u25CF', dotColor: '#3B82F6', textColor: '#F9FAFB', textWeight: 'Medium' },
  ]

  const navIds: string[] = []
  for (let i = 0; i < navStates.length; i++) {
    const ns = navStates[i]
    const x = i * 220
    const comp = await agent.createComponent({ name: `State=${ns.state}`, x, y: navY + 28, width: 200, height: 36 })

    if (ns.fillColor) {
      await agent.setFills(comp, [{ color: ns.fillColor }])
      await bindFill(comp, ns.fillVar)
    } else {
      await agent.setFills(comp, [])
    }

    await agent.setCornerRadius(comp, 8)
    await bindAllCorners(comp, 'radius/md')

    await agent.createText({ text: ns.dotChar, x: 0, y: 0, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: ns.dotColor }], parentId: comp })
    await agent.createText({ text: 'Nav Label', x: 0, y: 0, fontSize: 14, fontFamily: 'IBM Plex Sans', fontWeight: ns.textWeight, fills: [{ color: ns.textColor }], parentId: comp })

    await agent.createAutoLayout(comp, 'HORIZONTAL', 8, { top: 8, right: 12, bottom: 8, left: 12 })
    await agent.send('SET_LAYOUT_ALIGN', { nodeId: comp, counterAxisAlignItems: 'CENTER' })

    navIds.push(comp)
  }

  const navSetId = await agent.send('COMBINE_AS_VARIANTS', { componentIds: navIds, name: 'Nav Item' })
  console.log(`Created: Nav Item component set (${navSetId})`)

  // ════════════════════════════════════════
  // 3. INPUT → Component Set with State=Default|Focused|Error|Disabled
  // ════════════════════════════════════════
  console.log('\n--- Inputs ---')

  const oldInputs = await agent.findNodes({ name: 'Input*' })
  for (const n of oldInputs) {
    try { await agent.deleteNode(n.id) } catch {}
  }
  const oldInputLabel = (await agent.findNodes({ name: 'Input Fields' })).filter((n: any) => n.type === 'TEXT')
  for (const n of oldInputLabel) {
    try { await agent.deleteNode(n.id) } catch {}
  }

  const inputY = 3640

  await agent.createText({ text: 'Input Fields', x: 0, y: inputY, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }] })

  const inputStates = [
    { state: 'Default',  strokeColor: '#374151', strokeVar: 'border/strong',  textColor: '#6B7280', text: 'Placeholder text...', opacity: 1 },
    { state: 'Focused',  strokeColor: '#3B82F6', strokeVar: 'accent/default', textColor: '#F9FAFB', text: 'Input value',          opacity: 1 },
    { state: 'Error',    strokeColor: '#EF4444', strokeVar: 'status/error',   textColor: '#F9FAFB', text: 'Input value',          opacity: 1 },
    { state: 'Disabled', strokeColor: '#374151', strokeVar: 'border/strong',  textColor: '#4B5563', text: 'Disabled',             opacity: 0.5 },
  ]

  const inputIds: string[] = []
  for (let i = 0; i < inputStates.length; i++) {
    const is = inputStates[i]
    const x = i * 300
    const comp = await agent.createComponent({ name: `State=${is.state}`, x, y: inputY + 28, width: 280, height: 40 })
    await agent.setFills(comp, [{ color: '#111827' }])
    await agent.setCornerRadius(comp, 8)
    await agent.setStrokes(comp, [{ color: is.strokeColor }], 1)
    await bindFill(comp, 'bg/secondary')
    await bindStroke(comp, is.strokeVar)
    await bindAllCorners(comp, 'radius/md')

    if (is.opacity < 1) {
      await agent.send('SET_OPACITY', { nodeId: comp, opacity: is.opacity })
    }

    await agent.createText({ text: is.text, x: 0, y: 0, fontSize: 14, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: is.textColor }], parentId: comp })
    await agent.createAutoLayout(comp, 'HORIZONTAL', 0, { top: 10, right: 12, bottom: 10, left: 12 })
    await agent.send('SET_LAYOUT_ALIGN', { nodeId: comp, counterAxisAlignItems: 'CENTER' })

    inputIds.push(comp)
  }

  const inputSetId = await agent.send('COMBINE_AS_VARIANTS', { componentIds: inputIds, name: 'Input' })
  console.log(`Created: Input component set (${inputSetId})`)

  // ════════════════════════════════════════
  // 4. CONTRACT CARD → Component Set with State=Default|Hover|Selected
  // ════════════════════════════════════════
  console.log('\n--- Contract Card ---')

  const oldCards = await agent.findNodes({ name: 'Contract Card' })
  for (const n of oldCards) {
    try { await agent.deleteNode(n.id) } catch {}
  }

  const cardY = 3760

  await agent.createText({ text: 'Contract Card', x: 0, y: cardY, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }] })

  const cardStates = [
    { state: 'Default',  bgColor: '#111827', bgVar: 'bg/secondary', borderColor: '#1F2937', borderVar: 'border/default', opacity: 1 },
    { state: 'Hover',    bgColor: '#1F2937', bgVar: 'bg/tertiary',  borderColor: '#374151', borderVar: 'border/strong',  opacity: 1 },
    { state: 'Selected', bgColor: '#111827', bgVar: 'bg/secondary', borderColor: '#3B82F6', borderVar: 'accent/default', opacity: 1 },
  ]

  const cardIds: string[] = []
  for (let i = 0; i < cardStates.length; i++) {
    const cs = cardStates[i]
    const x = i * 660
    const comp = await agent.createComponent({ name: `State=${cs.state}`, x, y: cardY + 28, width: 620, height: 84 })
    await agent.setFills(comp, [{ color: cs.bgColor }])
    await agent.setCornerRadius(comp, 8)
    await agent.setStrokes(comp, [{ color: cs.borderColor }], 1)
    await bindFill(comp, cs.bgVar)
    await bindStroke(comp, cs.borderVar)
    await bindAllCorners(comp, 'radius/md')

    await agent.createText({ text: 'ContractName', x: 16, y: 12, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fills: [{ color: '#F9FAFB' }], parentId: comp })
    await agent.createText({ text: '0x7a3b...f42d', x: 16, y: 34, fontSize: 13, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#6B7280' }], parentId: comp })

    const dot = await agent.createEllipse({ x: 440, y: 16, width: 8, height: 8, fills: [{ color: '#22C55E' }], parentId: comp })
    await bindFill(dot, 'status/success')
    await agent.createText({ text: 'Verified', x: 454, y: 12, fontSize: 13, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fills: [{ color: '#22C55E' }], parentId: comp })
    await agent.createText({ text: '2 min ago', x: 16, y: 58, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: '#4B5563' }], parentId: comp })
    await agent.createText({ text: 'Gas: 1,247,832', x: 440, y: 58, fontSize: 12, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#4B5563' }], parentId: comp })

    cardIds.push(comp)
  }

  const cardSetId = await agent.send('COMBINE_AS_VARIANTS', { componentIds: cardIds, name: 'Contract Card' })
  console.log(`Created: Contract Card component set (${cardSetId})`)

  // ════════════════════════════════════════
  // 5. Reposition remaining standalone components
  // ════════════════════════════════════════
  console.log('\n--- Repositioning standalone components ---')

  let y = 3960

  // Window Chrome stays as single component (no meaningful states)
  const chromeLabel = (await agent.findNodes({ name: 'Window Chrome' })).filter((n: any) => n.type === 'TEXT')
  const chromeComp = (await agent.findNodes({ name: 'Window Chrome' })).filter((n: any) => n.type === 'COMPONENT')
  if (chromeLabel.length > 0) {
    await agent.move(chromeLabel[0].id, 0, y)
    y += 28
  }
  if (chromeComp.length > 0) {
    await agent.move(chromeComp[0].id, 0, y)
    y += 84
  }

  // Code Block stays as single component
  const codeLabel = (await agent.findNodes({ name: 'Code Block' })).filter((n: any) => n.type === 'TEXT')
  const codeComp = (await agent.findNodes({ name: 'Code Block' })).filter((n: any) => n.type === 'COMPONENT')
  if (codeLabel.length > 0) {
    await agent.move(codeLabel[0].id, 0, y)
    y += 28
  }
  if (codeComp.length > 0) {
    await agent.move(codeComp[0].id, 0, y)
    y += 220
  }

  // Status Bar stays as single component
  const statusLabel = (await agent.findNodes({ name: 'Status Bar' })).filter((n: any) => n.type === 'TEXT')
  const statusComp = (await agent.findNodes({ name: 'Status Bar' })).filter((n: any) => n.type === 'COMPONENT')
  if (statusLabel.length > 0) {
    await agent.move(statusLabel[0].id, 0, y)
    y += 28
  }
  if (statusComp.length > 0) {
    await agent.move(statusComp[0].id, 0, y)
    y += 68
  }

  console.log(`\nPage ends at y=${y}`)

  const page = await agent.getPage(0)
  await agent.zoomTo(page.map((n: any) => n.id))
  await agent.notify('All components converted to variant sets!')
  console.log('Done!')
  agent.disconnect()
}

main().catch(console.error)
