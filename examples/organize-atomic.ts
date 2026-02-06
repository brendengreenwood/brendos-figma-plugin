import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()
  console.log('Connected')

  const allVars = await agent.send('FIND_VARIABLES', {})
  const varByName = new Map<string, string>()
  for (const v of allVars) varByName.set(v.name, v.id)

  async function bindFill(nodeId: string, varName: string): Promise<void> {
    const vid = varByName.get(varName)
    if (!vid) return
    try { await agent.send('BIND_VARIABLE', { nodeId, field: 'fill', variableId: vid }) } catch {}
  }

  // ── Clean up stray instances and old labels ──
  console.log('Cleaning up...')
  const page = await agent.getPage(0)
  const strayInstances = page.filter((n: any) => n.type === 'INSTANCE')
  for (const inst of strayInstances) {
    try { await agent.deleteNode(inst.id) } catch {}
  }
  console.log(`Removed ${strayInstances.length} stray instances`)

  // Delete old section header "07 / Component Library"
  const oldLibHeader = page.filter((n: any) => n.name === '07 / Component Library')
  for (const n of oldLibHeader) {
    try { await agent.deleteNode(n.id) } catch {}
  }

  // Delete old "Button Components" section frame
  const oldBtnSection = page.filter((n: any) => n.name === 'Button Components')
  for (const n of oldBtnSection) {
    try { await agent.deleteNode(n.id) } catch {}
  }

  // Delete all loose text labels from old layout
  const labelNames = [
    'Default', 'Hover', 'Active', 'Focus', 'Disabled', 'Loading',
    'Primary', 'Secondary', 'Ghost',
    'Status Badges', 'Nav Items', 'Input Fields', 'Contract Card',
    'Window Chrome', 'Code Block', 'Status Bar',
  ]
  for (const name of labelNames) {
    const nodes = page.filter((n: any) => n.type === 'TEXT' && n.name === name)
    for (const n of nodes) {
      try { await agent.deleteNode(n.id) } catch {}
    }
  }
  console.log('Cleaned up old labels')

  // ════════════════════════════════════════════════════════
  // SECTION BUILDER
  // ════════════════════════════════════════════════════════
  const sectionWidth = 1400

  async function createSectionHeader(
    title: string,
    subtitle: string,
    y: number,
    level: 'major' | 'minor' = 'major'
  ): Promise<number> {
    if (level === 'major') {
      const frame = await agent.createFrame({ name: title, x: 0, y, width: sectionWidth, height: 56 })
      await agent.setFills(frame, [{ color: '#111827' }])
      await bindFill(frame, 'bg/secondary')
      await agent.setCornerRadius(frame, 6)

      await agent.createText({
        text: title.toUpperCase(),
        x: 20, y: 10,
        fontSize: 18,
        fontFamily: 'IBM Plex Sans',
        fontWeight: 'Bold',
        fills: [{ color: '#F9FAFB' }],
        parentId: frame,
      })
      await agent.createText({
        text: subtitle,
        x: 20, y: 34,
        fontSize: 12,
        fontFamily: 'IBM Plex Mono',
        fontWeight: 'Regular',
        fills: [{ color: '#6B7280' }],
        parentId: frame,
      })
      return y + 72
    }

    // Minor subsection label
    await agent.createText({
      text: title,
      x: 0, y,
      fontSize: 14,
      fontFamily: 'IBM Plex Mono',
      fontWeight: 'Medium',
      fills: [{ color: '#3B82F6' }],
    })
    if (subtitle) {
      await agent.createText({
        text: subtitle,
        x: 200, y: y + 2,
        fontSize: 12,
        fontFamily: 'IBM Plex Mono',
        fontWeight: 'Regular',
        fills: [{ color: '#4B5563' }],
      })
    }
    return y + 24
  }

  // ════════════════════════════════════════════════════════
  // LAYOUT
  // ════════════════════════════════════════════════════════
  let y = 2960

  // ── 07 / ATOMS ──
  y = await createSectionHeader(
    '07 / Atoms',
    'Smallest indivisible UI primitives \u2014 buttons, badges, inputs',
    y,
    'major'
  )

  // Buttons subsection
  y = await createSectionHeader('Buttons', '3 types \u00D7 6 states', y, 'minor')

  // Column headers for button states
  const stateNames = ['Default', 'Hover', 'Active', 'Focus', 'Disabled', 'Loading']
  const colWidth = 200
  const colGap = 20
  for (let i = 0; i < stateNames.length; i++) {
    await agent.createText({
      text: stateNames[i],
      x: 120 + i * (colWidth + colGap),
      y,
      fontSize: 11,
      fontFamily: 'IBM Plex Mono',
      fontWeight: 'Regular',
      fills: [{ color: '#6B7280' }],
    })
  }
  y += 20

  // Move button component sets
  const buttonTypes = ['Primary', 'Secondary', 'Ghost']
  for (const bt of buttonTypes) {
    const setName = `Button / ${bt}`
    const sets = (await agent.findNodes({ name: setName })).filter((n: any) => n.type === 'COMPONENT_SET')
    if (sets.length > 0) {
      // Row label
      await agent.createText({
        text: bt,
        x: 0, y: y + 12,
        fontSize: 14,
        fontFamily: 'IBM Plex Sans',
        fontWeight: 'Medium',
        fills: [{ color: '#F9FAFB' }],
      })
      await agent.move(sets[0].id, 120, y)
      console.log(`  ${setName} -> y=${y}`)
    }
    y += 72
  }
  y += 16

  // Badge subsection
  y = await createSectionHeader('Badge', '3 status variants', y, 'minor')
  const badgeSets = (await agent.findNodes({ name: 'Badge' })).filter((n: any) => n.type === 'COMPONENT_SET')
  if (badgeSets.length > 0) {
    await agent.move(badgeSets[0].id, 0, y)
    console.log(`  Badge -> y=${y}`)
  }
  y += 60

  // Input subsection
  y = await createSectionHeader('Input', '4 states: default, focused, error, disabled', y, 'minor')
  const inputSets = (await agent.findNodes({ name: 'Input' })).filter((n: any) => n.type === 'COMPONENT_SET')
  if (inputSets.length > 0) {
    await agent.move(inputSets[0].id, 0, y)
    console.log(`  Input -> y=${y}`)
  }
  y += 72

  y += 40 // gap between atoms and molecules

  // ── 08 / MOLECULES ──
  y = await createSectionHeader(
    '08 / Molecules',
    'Atoms combined into functional UI groups',
    y,
    'major'
  )

  // Nav Item
  y = await createSectionHeader('Nav Item', '3 states: default, hover, active', y, 'minor')
  const navSets = (await agent.findNodes({ name: 'Nav Item' })).filter((n: any) => n.type === 'COMPONENT_SET')
  if (navSets.length > 0) {
    await agent.move(navSets[0].id, 0, y)
    console.log(`  Nav Item -> y=${y}`)
  }
  y += 64

  // Window Chrome
  y = await createSectionHeader('Window Chrome', 'Traffic light dots + title bar', y, 'minor')
  const chromeComps = (await agent.findNodes({ name: 'Window Chrome' })).filter((n: any) => n.type === 'COMPONENT')
  if (chromeComps.length > 0) {
    await agent.move(chromeComps[0].id, 0, y)
    console.log(`  Window Chrome -> y=${y}`)
  }
  y += 72

  // Status Bar
  y = await createSectionHeader('Status Bar', 'Chain info + connection status', y, 'minor')
  const statusComps = (await agent.findNodes({ name: 'Status Bar' })).filter((n: any) => n.type === 'COMPONENT')
  if (statusComps.length > 0) {
    await agent.move(statusComps[0].id, 0, y)
    console.log(`  Status Bar -> y=${y}`)
  }
  y += 60

  y += 40 // gap between molecules and organisms

  // ── 09 / ORGANISMS ──
  y = await createSectionHeader(
    '09 / Organisms',
    'Complex components built from atoms + molecules',
    y,
    'major'
  )

  // Contract Card
  y = await createSectionHeader('Contract Card', '3 states: default, hover, selected', y, 'minor')
  const cardSets = (await agent.findNodes({ name: 'Contract Card' })).filter((n: any) => n.type === 'COMPONENT_SET')
  if (cardSets.length > 0) {
    await agent.move(cardSets[0].id, 0, y)
    console.log(`  Contract Card -> y=${y}`)
  }
  y += 116

  // Code Block
  y = await createSectionHeader('Code Block', 'Syntax-highlighted code display', y, 'minor')
  const codeComps = (await agent.findNodes({ name: 'Code Block' })).filter((n: any) => n.type === 'COMPONENT')
  if (codeComps.length > 0) {
    await agent.move(codeComps[0].id, 0, y)
    console.log(`  Code Block -> y=${y}`)
  }
  y += 216

  console.log(`\nPage organized into Atomic Design hierarchy.`)
  console.log(`  07 / Atoms:     y=2960`)
  console.log(`  08 / Molecules: y=~${3500}`)
  console.log(`  09 / Organisms: y=~${3900}`)
  console.log(`  Total end:      y=${y}`)

  const finalPage = await agent.getPage(0)
  await agent.zoomTo(finalPage.map((n: any) => n.id))
  await agent.notify('Organized: Atoms \u2192 Molecules \u2192 Organisms')
  console.log('Done!')
  agent.disconnect()
}

main().catch(console.error)
