import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()
  console.log('Connected — building icons + User Profile Card')

  const allVars = await agent.send('FIND_VARIABLES', {})
  const v = new Map<string, string>()
  for (const vr of allVars) v.set(vr.name, vr.id)

  async function bindFill(nodeId: string, varName: string): Promise<void> {
    const vid = v.get(varName)
    if (!vid) return
    try { await agent.send('BIND_VARIABLE', { nodeId, field: 'fill', variableId: vid }) } catch {}
  }
  async function bindStroke(nodeId: string, varName: string): Promise<void> {
    const vid = v.get(varName)
    if (!vid) return
    try { await agent.send('BIND_VARIABLE', { nodeId, field: 'stroke', variableId: vid }) } catch {}
  }
  async function bindCorners(nodeId: string, varName: string): Promise<void> {
    const vid = v.get(varName)
    if (!vid) return
    for (const c of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) {
      try { await agent.send('BIND_VARIABLE', { nodeId, field: c, variableId: vid }) } catch {}
    }
  }

  // ════════════════════════════════════════
  // ICONS — text-based icon atoms using unicode
  // ════════════════════════════════════════
  console.log('\n--- Creating Icon atoms ---')

  const iconStartY = 3392 - 80 // place above badges in the atoms section
  // Actually let's put them at the end of atoms, before molecules
  // Atoms section: buttons end ~3308, badge ~3392, input ~3488
  // Let's find the right spot
  const page = await agent.getPage(0)
  const moleculesHeader = page.find((n: any) => n.name === '08 / Molecules')
  const moleculesY = moleculesHeader ? moleculesHeader.y : 3528

  // Place icons just before molecules
  let iconY = moleculesY - 120

  await agent.createText({
    text: 'Icons',
    x: 0, y: iconY,
    fontSize: 14,
    fontFamily: 'IBM Plex Mono',
    fontWeight: 'Medium',
    fills: [{ color: '#3B82F6' }],
  })
  await agent.createText({
    text: 'Text-based icon components, 20x20',
    x: 200, y: iconY + 2,
    fontSize: 12,
    fontFamily: 'IBM Plex Mono',
    fontWeight: 'Regular',
    fills: [{ color: '#4B5563' }],
  })
  iconY += 24

  const iconDefs = [
    { name: 'Message', char: '\u2709' },
    { name: 'Settings', char: '\u2699' },
    { name: 'User', char: '\u25CB' },
    { name: 'Code', char: '\u2039\u203A' },
    { name: 'Link', char: '\u2197' },
    { name: 'Star', char: '\u2605' },
    { name: 'Check', char: '\u2713' },
    { name: 'Close', char: '\u2715' },
    { name: 'Edit', char: '\u270E' },
    { name: 'Copy', char: '\u2398' },
  ]

  const iconIds: Record<string, string> = {}
  for (let i = 0; i < iconDefs.length; i++) {
    const def = iconDefs[i]
    const x = i * 60
    const comp = await agent.createComponent({
      name: `Atoms / Icon / ${def.name}`,
      x, y: iconY, width: 32, height: 32,
    })
    await agent.setFills(comp, [])
    await agent.setCornerRadius(comp, 4)
    await agent.createAutoLayout(comp, 'HORIZONTAL', 0, 0)
    await agent.send('SET_LAYOUT_ALIGN', {
      nodeId: comp,
      primaryAxisAlignItems: 'CENTER',
      counterAxisAlignItems: 'CENTER',
    })

    const icon = await agent.createText({
      text: def.char,
      x: 0, y: 0,
      fontSize: 16,
      fontFamily: 'IBM Plex Sans',
      fontWeight: 'Regular',
      fills: [{ color: '#9CA3AF' }],
      parentId: comp,
    })
    await bindFill(icon, 'text/secondary')

    iconIds[def.name] = comp
    console.log(`  Icon: ${def.name}`)
  }

  // ════════════════════════════════════════
  // USER PROFILE CARD
  // ════════════════════════════════════════
  console.log('\n--- Creating User Profile Card ---')

  // Find the organisms section
  const organismsHeader = page.find((n: any) => n.name === '09 / Organisms')
  const organismsEndY = 4144 + 216 + 40

  // Section label
  await agent.createText({
    text: 'User Profile Card',
    x: 0, y: organismsEndY,
    fontSize: 14,
    fontFamily: 'IBM Plex Mono',
    fontWeight: 'Medium',
    fills: [{ color: '#3B82F6' }],
  })
  await agent.createText({
    text: 'Organism — avatar, info, stats, actions using atom instances',
    x: 200, y: organismsEndY + 2,
    fontSize: 12,
    fontFamily: 'IBM Plex Mono',
    fontWeight: 'Regular',
    fills: [{ color: '#4B5563' }],
  })

  const cardY = organismsEndY + 28

  // ── Card shell ──
  const card = await agent.createComponent({
    name: 'Organisms / User Profile Card',
    x: 0, y: cardY,
    width: 380, height: 260,
  })
  await agent.setFills(card, [{ color: '#111827' }])
  await agent.setCornerRadius(card, 12)
  await agent.setStrokes(card, [{ color: '#1F2937' }], 1)
  await bindFill(card, 'bg/secondary')
  await bindStroke(card, 'border/default')
  await bindCorners(card, 'radius/lg')
  await agent.createAutoLayout(card, 'VERTICAL', 16, { top: 20, right: 20, bottom: 20, left: 20 })
  console.log('Card shell created')

  // ── Row 1: Avatar + Name + Status Badge ──
  const topRow = await agent.createFrame({
    name: 'User Header',
    x: 0, y: 0, width: 340, height: 48,
    parentId: card,
  })
  await agent.setFills(topRow, [])
  await agent.createAutoLayout(topRow, 'HORIZONTAL', 12, 0)
  await agent.send('SET_LAYOUT_ALIGN', {
    nodeId: topRow,
    counterAxisAlignItems: 'CENTER',
    primaryAxisSizingMode: 'AUTO',
    counterAxisSizingMode: 'AUTO',
  })
  await agent.send('SET_PROPERTY', { nodeId: topRow, property: 'layoutAlign', value: 'STRETCH' })

  // Avatar circle with initials
  const avatarFrame = await agent.createFrame({
    name: 'Avatar',
    x: 0, y: 0, width: 48, height: 48,
    parentId: topRow,
  })
  await agent.setFills(avatarFrame, [{ color: '#3B82F6' }])
  await agent.setCornerRadius(avatarFrame, 9999)
  await bindFill(avatarFrame, 'accent/default')
  await bindCorners(avatarFrame, 'radius/full')
  await agent.createAutoLayout(avatarFrame, 'HORIZONTAL', 0, 0)
  await agent.send('SET_LAYOUT_ALIGN', {
    nodeId: avatarFrame,
    primaryAxisAlignItems: 'CENTER',
    counterAxisAlignItems: 'CENTER',
  })

  const initials = await agent.createText({
    text: 'JD',
    x: 0, y: 0,
    fontSize: 18,
    fontFamily: 'IBM Plex Sans',
    fontWeight: 'Bold',
    fills: [{ color: '#FFFFFF' }],
    parentId: avatarFrame,
  })

  // Name + role stack
  const nameCol = await agent.createFrame({
    name: 'Name Info',
    x: 0, y: 0, width: 200, height: 40,
    parentId: topRow,
  })
  await agent.setFills(nameCol, [])
  await agent.createAutoLayout(nameCol, 'VERTICAL', 2, 0)
  await agent.send('SET_LAYOUT_ALIGN', {
    nodeId: nameCol,
    primaryAxisSizingMode: 'AUTO',
    counterAxisSizingMode: 'AUTO',
  })
  await agent.send('SET_PROPERTY', { nodeId: nameCol, property: 'layoutGrow', value: 1 })

  const nameText = await agent.createText({
    text: 'Jane Doe',
    x: 0, y: 0,
    fontSize: 16,
    fontFamily: 'IBM Plex Sans',
    fontWeight: 'Medium',
    fills: [{ color: '#F9FAFB' }],
    parentId: nameCol,
  })
  await bindFill(nameText, 'text/primary')

  const roleText = await agent.createText({
    text: 'Senior Engineer',
    x: 0, y: 0,
    fontSize: 13,
    fontFamily: 'IBM Plex Sans',
    fontWeight: 'Regular',
    fills: [{ color: '#6B7280' }],
    parentId: nameCol,
  })
  await bindFill(roleText, 'text/muted')

  // Badge instance (Status=Success → online)
  const badge = await agent.createInstance('5:603', 0, 0, topRow)
  console.log('Header row: avatar + name + badge')

  // ── Row 2: Stats bar ──
  const statsRow = await agent.createFrame({
    name: 'Stats',
    x: 0, y: 0, width: 340, height: 56,
    parentId: card,
  })
  await agent.setFills(statsRow, [{ color: '#0B0F19' }])
  await agent.setCornerRadius(statsRow, 8)
  await bindFill(statsRow, 'bg/primary')
  await bindCorners(statsRow, 'radius/md')
  await agent.createAutoLayout(statsRow, 'HORIZONTAL', 0, { top: 12, right: 0, bottom: 12, left: 0 })
  await agent.send('SET_LAYOUT_ALIGN', {
    nodeId: statsRow,
    primaryAxisAlignItems: 'SPACE_BETWEEN',
    counterAxisAlignItems: 'CENTER',
  })
  await agent.send('SET_PROPERTY', { nodeId: statsRow, property: 'layoutAlign', value: 'STRETCH' })

  const stats = [
    { label: 'Commits', value: '1,247' },
    { label: 'PRs', value: '89' },
    { label: 'Reviews', value: '342' },
  ]

  for (const stat of stats) {
    const col = await agent.createFrame({
      name: stat.label,
      x: 0, y: 0, width: 100, height: 36,
      parentId: statsRow,
    })
    await agent.setFills(col, [])
    await agent.createAutoLayout(col, 'VERTICAL', 2, 0)
    await agent.send('SET_LAYOUT_ALIGN', {
      nodeId: col,
      primaryAxisAlignItems: 'CENTER',
      counterAxisAlignItems: 'CENTER',
      primaryAxisSizingMode: 'AUTO',
      counterAxisSizingMode: 'AUTO',
    })
    await agent.send('SET_PROPERTY', { nodeId: col, property: 'layoutGrow', value: 1 })

    const valText = await agent.createText({
      text: stat.value,
      x: 0, y: 0,
      fontSize: 18,
      fontFamily: 'IBM Plex Mono',
      fontWeight: 'Medium',
      fills: [{ color: '#F9FAFB' }],
      parentId: col,
    })
    await bindFill(valText, 'text/primary')

    const lblText = await agent.createText({
      text: stat.label,
      x: 0, y: 0,
      fontSize: 11,
      fontFamily: 'IBM Plex Sans',
      fontWeight: 'Regular',
      fills: [{ color: '#6B7280' }],
      parentId: col,
    })
    await bindFill(lblText, 'text/muted')
  }
  console.log('Stats row: commits, PRs, reviews')

  // ── Row 3: Action buttons (instances of our atoms) ──
  const actionsRow = await agent.createFrame({
    name: 'Actions',
    x: 0, y: 0, width: 340, height: 40,
    parentId: card,
  })
  await agent.setFills(actionsRow, [])
  await agent.createAutoLayout(actionsRow, 'HORIZONTAL', 8, 0)
  await agent.send('SET_LAYOUT_ALIGN', {
    nodeId: actionsRow,
    counterAxisAlignItems: 'CENTER',
    primaryAxisSizingMode: 'AUTO',
    counterAxisSizingMode: 'AUTO',
  })
  await agent.send('SET_PROPERTY', { nodeId: actionsRow, property: 'layoutAlign', value: 'STRETCH' })

  // Message icon instance
  const msgIcon = await agent.createInstance(iconIds['Message'], 0, 0, actionsRow)

  // Primary button: "Message"
  const msgBtn = await agent.createInstance('5:561', 0, 0, actionsRow)
  await agent.send('SET_PROPERTY', { nodeId: msgBtn, property: 'layoutGrow', value: 1 })

  // Ghost button: "View Profile"
  const viewBtn = await agent.createInstance('5:589', 0, 0, actionsRow)
  await agent.send('SET_PROPERTY', { nodeId: viewBtn, property: 'layoutGrow', value: 1 })

  // Settings icon instance
  const settingsIcon = await agent.createInstance(iconIds['Settings'], 0, 0, actionsRow)

  console.log('Actions row: icon + primary btn + ghost btn + icon')

  // ── Zoom ──
  await agent.zoomTo([card])
  await agent.notify('User Profile Card + 10 icon atoms created!')
  console.log('\nDone!')
  agent.disconnect()
}

main().catch(console.error)
