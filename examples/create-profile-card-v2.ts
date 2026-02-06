import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()
  console.log('Connected — building User Profile Card v2')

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

  async function autoLayout(
    nodeId: string,
    dir: 'HORIZONTAL' | 'VERTICAL',
    spacing: number,
    padding: number | { top?: number; right?: number; bottom?: number; left?: number },
    opts?: {
      primaryAlign?: string
      counterAlign?: string
      primarySizing?: string
      counterSizing?: string
      stretch?: boolean
      grow?: number
    }
  ): Promise<void> {
    await agent.createAutoLayout(nodeId, dir, spacing, padding)
    const layoutProps: Record<string, unknown> = {}
    if (opts?.primaryAlign) layoutProps.primaryAxisAlignItems = opts.primaryAlign
    if (opts?.counterAlign) layoutProps.counterAxisAlignItems = opts.counterAlign
    if (opts?.primarySizing) layoutProps.primaryAxisSizingMode = opts.primarySizing
    if (opts?.counterSizing) layoutProps.counterAxisSizingMode = opts.counterSizing
    if (Object.keys(layoutProps).length > 0) {
      await agent.send('SET_LAYOUT_ALIGN', { nodeId, ...layoutProps })
    }
    if (opts?.stretch) {
      await agent.send('SET_PROPERTY', { nodeId, property: 'layoutAlign', value: 'STRETCH' })
    }
    if (opts?.grow !== undefined) {
      await agent.send('SET_PROPERTY', { nodeId, property: 'layoutGrow', value: opts.grow })
    }
  }

  const cardY = 4400

  // Section label
  await agent.createText({
    text: 'User Profile Card',
    x: 0, y: cardY - 28,
    fontSize: 14, fontFamily: 'IBM Plex Mono', fontWeight: 'Medium',
    fills: [{ color: '#3B82F6' }],
  })
  await agent.createText({
    text: 'Organism — uses Badge, Button, Icon atom instances',
    x: 200, y: cardY - 26,
    fontSize: 12, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular',
    fills: [{ color: '#4B5563' }],
  })

  // ── Create card as FRAME first, convert to component at end ──
  const card = await agent.createFrame({
    name: 'Organisms / User Profile Card',
    x: 0, y: cardY, width: 380, height: 400,
  })
  await agent.setFills(card, [{ color: '#111827' }])
  await agent.setCornerRadius(card, 12)
  await agent.setStrokes(card, [{ color: '#1F2937' }], 1)
  await bindFill(card, 'bg/secondary')
  await bindStroke(card, 'border/default')
  await bindCorners(card, 'radius/lg')

  // ═══ ROW 1: User Header ═══
  const header = await agent.createFrame({
    name: 'User Header', x: 20, y: 20, width: 340, height: 48, parentId: card,
  })
  await agent.setFills(header, [])

  // Avatar
  const avatar = await agent.createFrame({
    name: 'Avatar', x: 0, y: 0, width: 48, height: 48, parentId: header,
  })
  await agent.setFills(avatar, [{ color: '#3B82F6' }])
  await agent.setCornerRadius(avatar, 9999)
  await bindFill(avatar, 'accent/default')
  await bindCorners(avatar, 'radius/full')

  const initials = await agent.createText({
    text: 'JD', x: 12, y: 12,
    fontSize: 18, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold',
    fills: [{ color: '#FFFFFF' }], parentId: avatar,
  })

  // Set avatar auto-layout to center the initials, fixed 48x48
  await autoLayout(avatar, 'HORIZONTAL', 0, 0, {
    primaryAlign: 'CENTER', counterAlign: 'CENTER',
    primarySizing: 'FIXED', counterSizing: 'FIXED',
  })

  // Name column
  const nameCol = await agent.createFrame({
    name: 'Name Info', x: 60, y: 4, width: 180, height: 40, parentId: header,
  })
  await agent.setFills(nameCol, [])

  const nameText = await agent.createText({
    text: 'Jane Doe', x: 0, y: 0,
    fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium',
    fills: [{ color: '#F9FAFB' }], parentId: nameCol,
  })
  await bindFill(nameText, 'text/primary')

  const roleText = await agent.createText({
    text: 'Senior Engineer', x: 0, y: 22,
    fontSize: 13, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular',
    fills: [{ color: '#6B7280' }], parentId: nameCol,
  })
  await bindFill(roleText, 'text/muted')

  await autoLayout(nameCol, 'VERTICAL', 2, 0, {
    primarySizing: 'AUTO', counterSizing: 'AUTO', grow: 1,
  })

  // Badge instance
  const badge = await agent.createInstance('5:603', 260, 8, header)

  // Now set header auto-layout
  await autoLayout(header, 'HORIZONTAL', 12, 0, {
    counterAlign: 'CENTER',
    primarySizing: 'AUTO', counterSizing: 'AUTO',
    stretch: true,
  })
  console.log('Header row done')

  // ═══ ROW 2: Stats ═══
  const stats = await agent.createFrame({
    name: 'Stats', x: 20, y: 84, width: 340, height: 64, parentId: card,
  })
  await agent.setFills(stats, [{ color: '#0B0F19' }])
  await agent.setCornerRadius(stats, 8)
  await bindFill(stats, 'bg/primary')
  await bindCorners(stats, 'radius/md')

  const statData = [
    { label: 'Commits', value: '1,247' },
    { label: 'PRs', value: '89' },
    { label: 'Reviews', value: '342' },
  ]

  for (let i = 0; i < statData.length; i++) {
    const s = statData[i]
    const col = await agent.createFrame({
      name: s.label, x: i * 113, y: 0, width: 113, height: 64, parentId: stats,
    })
    await agent.setFills(col, [])

    const valText = await agent.createText({
      text: s.value, x: 0, y: 12,
      fontSize: 18, fontFamily: 'IBM Plex Mono', fontWeight: 'Medium',
      fills: [{ color: '#F9FAFB' }], parentId: col,
    })
    await bindFill(valText, 'text/primary')

    const lblText = await agent.createText({
      text: s.label, x: 0, y: 38,
      fontSize: 11, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular',
      fills: [{ color: '#6B7280' }], parentId: col,
    })
    await bindFill(lblText, 'text/muted')

    await autoLayout(col, 'VERTICAL', 2, { top: 12, right: 0, bottom: 12, left: 0 }, {
      primaryAlign: 'CENTER', counterAlign: 'CENTER',
      primarySizing: 'AUTO', counterSizing: 'AUTO',
      grow: 1,
    })
  }

  await autoLayout(stats, 'HORIZONTAL', 0, 0, {
    primaryAlign: 'SPACE_BETWEEN', counterAlign: 'CENTER',
    stretch: true,
  })
  console.log('Stats row done')

  // ═══ ROW 3: Actions ═══
  const actions = await agent.createFrame({
    name: 'Actions', x: 20, y: 164, width: 340, height: 40, parentId: card,
  })
  await agent.setFills(actions, [])

  // Find icon component IDs
  const msgIcons = await agent.findNodes({ name: 'Atoms / Icon / Message' })
  const msgIconComp = msgIcons.find((n: any) => n.type === 'COMPONENT')
  const settingsIcons = await agent.findNodes({ name: 'Atoms / Icon / Settings' })
  const settingsIconComp = settingsIcons.find((n: any) => n.type === 'COMPONENT')

  if (msgIconComp) {
    await agent.createInstance(msgIconComp.id, 0, 0, actions)
  }

  // Primary button
  const msgBtn = await agent.createInstance('5:561', 40, 0, actions)
  await agent.send('SET_PROPERTY', { nodeId: msgBtn, property: 'layoutGrow', value: 1 })

  // Ghost button
  const viewBtn = await agent.createInstance('5:589', 200, 0, actions)
  await agent.send('SET_PROPERTY', { nodeId: viewBtn, property: 'layoutGrow', value: 1 })

  if (settingsIconComp) {
    await agent.createInstance(settingsIconComp.id, 320, 0, actions)
  }

  await autoLayout(actions, 'HORIZONTAL', 8, 0, {
    counterAlign: 'CENTER',
    primarySizing: 'AUTO', counterSizing: 'AUTO',
    stretch: true,
  })
  console.log('Actions row done')

  // ═══ CARD AUTO-LAYOUT (last!) ═══
  await autoLayout(card, 'VERTICAL', 16, { top: 20, right: 20, bottom: 20, left: 20 }, {
    primarySizing: 'AUTO',
  })
  // Force width back to 380 after auto-layout
  await agent.resize(card, 380, 10)
  console.log('Card auto-layout applied')

  // Verify
  const result = await agent.getNode(card, 3)
  console.log('\nFinal: ' + Math.round(result.width) + 'x' + Math.round(result.height))
  if (result.children) {
    for (const c of result.children) {
      console.log('  ' + c.name + ': ' + Math.round(c.width) + 'x' + Math.round(c.height))
    }
  }

  await agent.zoomTo([card])
  await agent.notify('User Profile Card v2!')
  console.log('Done!')
  agent.disconnect()
}

main().catch(console.error)
