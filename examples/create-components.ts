import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()
  console.log('Connected')

  // Clean up old sample sections
  for (const name of ['07 / Sample Component', '08 / Sample Component*', 'Editor Panel', 'CLI Dashboard', '07 / Components', 'Token Annotations']) {
    const nodes = await agent.findNodes({ name })
    for (const n of nodes) {
      try { await agent.deleteNode(n.id) } catch {}
    }
  }

  // Variable lookup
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

  // ── Layout constants ──
  const startY = 2960
  let cursorX = 0
  let cursorY = startY

  // Section label
  const sectionLabel = await agent.createFrame({ name: '07 / Component Library', x: 0, y: cursorY, width: 1800, height: 50 })
  await agent.setFills(sectionLabel, [{ color: '#0D0D0D' }])
  await agent.createText({ text: '07 / Component Library', x: 0, y: 0, fontSize: 24, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }], parentId: sectionLabel })
  await agent.createText({ text: 'Reusable components with variants, built from design tokens', x: 0, y: 32, fontSize: 14, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: '#6B7280' }], parentId: sectionLabel })
  cursorY += 80

  // ════════════════════════════════════════════════════════
  // 1. BUTTONS — 3 variants: Primary, Secondary, Ghost
  // ════════════════════════════════════════════════════════
  await agent.createText({ text: 'Buttons', x: 0, y: cursorY, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }] })
  cursorY += 28

  // Primary
  const btnP = await agent.createComponent({ name: 'Button / Primary', x: 0, y: cursorY, width: 160, height: 40 })
  await agent.setFills(btnP, [{ color: '#3B82F6' }])
  await agent.setCornerRadius(btnP, 8)
  await bindFill(btnP, 'accent/default')
  await bindAllCorners(btnP, 'radius/md')
  await agent.createText({ text: 'Button Label', x: 0, y: 0, fontSize: 14, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fills: [{ color: '#FFFFFF' }], parentId: btnP })
  await agent.createAutoLayout(btnP, 'HORIZONTAL', 8, { top: 10, right: 24, bottom: 10, left: 24 })

  // Secondary
  const btnS = await agent.createComponent({ name: 'Button / Secondary', x: 200, y: cursorY, width: 160, height: 40 })
  await agent.setFills(btnS, [{ color: '#1F2937' }])
  await agent.setCornerRadius(btnS, 8)
  await agent.setStrokes(btnS, [{ color: '#374151' }], 1)
  await bindFill(btnS, 'bg/tertiary')
  await bindStroke(btnS, 'border/strong')
  await bindAllCorners(btnS, 'radius/md')
  await agent.createText({ text: 'Button Label', x: 0, y: 0, fontSize: 14, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fills: [{ color: '#F9FAFB' }], parentId: btnS })
  await agent.createAutoLayout(btnS, 'HORIZONTAL', 8, { top: 10, right: 24, bottom: 10, left: 24 })

  // Ghost
  const btnG = await agent.createComponent({ name: 'Button / Ghost', x: 400, y: cursorY, width: 160, height: 40 })
  await agent.setFills(btnG, [])
  await agent.setCornerRadius(btnG, 8)
  await bindAllCorners(btnG, 'radius/md')
  await agent.createText({ text: 'Button Label', x: 0, y: 0, fontSize: 14, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fills: [{ color: '#9CA3AF' }], parentId: btnG })
  await agent.createAutoLayout(btnG, 'HORIZONTAL', 8, { top: 10, right: 24, bottom: 10, left: 24 })

  console.log('Created: Buttons (Primary, Secondary, Ghost)')
  cursorY += 80

  // ════════════════════════════════════════════════════════
  // 2. BADGES — 3 variants: Success, Warning, Error
  // ════════════════════════════════════════════════════════
  await agent.createText({ text: 'Status Badges', x: 0, y: cursorY, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }] })
  cursorY += 28

  const badgeConfigs = [
    { label: 'Success', color: '#22C55E', varName: 'status/success', x: 0 },
    { label: 'Warning', color: '#F59E0B', varName: 'status/warning', x: 150 },
    { label: 'Error',   color: '#EF4444', varName: 'status/error',   x: 300 },
  ]

  for (const bc of badgeConfigs) {
    const badge = await agent.createComponent({ name: `Badge / ${bc.label}`, x: bc.x, y: cursorY, width: 120, height: 28 })
    await agent.setFills(badge, [{ color: '#111827' }])
    await agent.setCornerRadius(badge, 14)
    await agent.setStrokes(badge, [{ color: '#1F2937' }], 1)
    await bindFill(badge, 'bg/secondary')
    await bindStroke(badge, 'border/default')

    const dot = await agent.createEllipse({ x: 0, y: 0, width: 8, height: 8, fills: [{ color: bc.color }], parentId: badge })
    await bindFill(dot, bc.varName)
    await agent.createText({ text: bc.label, x: 0, y: 0, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fills: [{ color: bc.color }], parentId: badge })
    await agent.createAutoLayout(badge, 'HORIZONTAL', 6, { top: 6, right: 12, bottom: 6, left: 10 })
  }

  console.log('Created: Badges (Success, Warning, Error)')
  cursorY += 68

  // ════════════════════════════════════════════════════════
  // 3. NAV ITEMS — 2 variants: Default, Active
  // ════════════════════════════════════════════════════════
  await agent.createText({ text: 'Nav Items', x: 0, y: cursorY, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }] })
  cursorY += 28

  const navDef = await agent.createComponent({ name: 'Nav Item / Default', x: 0, y: cursorY, width: 184, height: 36 })
  await agent.setFills(navDef, [])
  await agent.setCornerRadius(navDef, 8)
  await bindAllCorners(navDef, 'radius/md')
  await agent.createText({ text: '\u25CB', x: 0, y: 0, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: '#6B7280' }], parentId: navDef })
  await agent.createText({ text: 'Nav Label', x: 0, y: 0, fontSize: 14, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: '#9CA3AF' }], parentId: navDef })
  await agent.createAutoLayout(navDef, 'HORIZONTAL', 8, { top: 8, right: 12, bottom: 8, left: 12 })

  const navAct = await agent.createComponent({ name: 'Nav Item / Active', x: 200, y: cursorY, width: 184, height: 36 })
  await agent.setFills(navAct, [{ color: '#1F2937' }])
  await agent.setCornerRadius(navAct, 8)
  await bindFill(navAct, 'bg/tertiary')
  await bindAllCorners(navAct, 'radius/md')
  await agent.createText({ text: '\u25CF', x: 0, y: 0, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: '#3B82F6' }], parentId: navAct })
  await agent.createText({ text: 'Nav Label', x: 0, y: 0, fontSize: 14, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fills: [{ color: '#F9FAFB' }], parentId: navAct })
  await agent.createAutoLayout(navAct, 'HORIZONTAL', 8, { top: 8, right: 12, bottom: 8, left: 12 })

  console.log('Created: Nav Items (Default, Active)')
  cursorY += 76

  // ════════════════════════════════════════════════════════
  // 4. INPUT FIELDS — 2 variants: Default, Focused
  // ════════════════════════════════════════════════════════
  await agent.createText({ text: 'Input Fields', x: 0, y: cursorY, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }] })
  cursorY += 28

  const inputDef = await agent.createComponent({ name: 'Input / Default', x: 0, y: cursorY, width: 280, height: 40 })
  await agent.setFills(inputDef, [{ color: '#111827' }])
  await agent.setCornerRadius(inputDef, 8)
  await agent.setStrokes(inputDef, [{ color: '#374151' }], 1)
  await bindFill(inputDef, 'bg/secondary')
  await bindStroke(inputDef, 'border/strong')
  await bindAllCorners(inputDef, 'radius/md')
  await agent.createText({ text: 'Placeholder text...', x: 0, y: 0, fontSize: 14, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: '#6B7280' }], parentId: inputDef })
  await agent.createAutoLayout(inputDef, 'HORIZONTAL', 0, { top: 10, right: 12, bottom: 10, left: 12 })

  const inputFoc = await agent.createComponent({ name: 'Input / Focused', x: 320, y: cursorY, width: 280, height: 40 })
  await agent.setFills(inputFoc, [{ color: '#111827' }])
  await agent.setCornerRadius(inputFoc, 8)
  await agent.setStrokes(inputFoc, [{ color: '#3B82F6' }], 1)
  await bindFill(inputFoc, 'bg/secondary')
  await bindStroke(inputFoc, 'accent/default')
  await bindAllCorners(inputFoc, 'radius/md')
  await agent.createText({ text: 'Input value', x: 0, y: 0, fontSize: 14, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: '#F9FAFB' }], parentId: inputFoc })
  await agent.createAutoLayout(inputFoc, 'HORIZONTAL', 0, { top: 10, right: 12, bottom: 10, left: 12 })

  console.log('Created: Input Fields (Default, Focused)')
  cursorY += 80

  // ════════════════════════════════════════════════════════
  // 5. CONTRACT CARD
  // ════════════════════════════════════════════════════════
  await agent.createText({ text: 'Contract Card', x: 0, y: cursorY, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }] })
  cursorY += 28

  const card = await agent.createComponent({ name: 'Contract Card', x: 0, y: cursorY, width: 620, height: 84 })
  await agent.setFills(card, [{ color: '#111827' }])
  await agent.setCornerRadius(card, 8)
  await agent.setStrokes(card, [{ color: '#1F2937' }], 1)
  await bindFill(card, 'bg/secondary')
  await bindStroke(card, 'border/default')
  await bindAllCorners(card, 'radius/md')

  const cardTitle = await agent.createText({ text: 'ContractName', x: 16, y: 12, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fills: [{ color: '#F9FAFB' }], parentId: card })
  const cardAddr = await agent.createText({ text: '0x7a3b...f42d', x: 16, y: 34, fontSize: 13, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#6B7280' }], parentId: card })
  const cardDot = await agent.createEllipse({ x: 440, y: 16, width: 8, height: 8, fills: [{ color: '#22C55E' }], parentId: card })
  await bindFill(cardDot, 'status/success')
  await agent.createText({ text: 'Verified', x: 454, y: 12, fontSize: 13, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fills: [{ color: '#22C55E' }], parentId: card })
  await agent.createText({ text: '2 min ago', x: 16, y: 58, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: '#4B5563' }], parentId: card })
  await agent.createText({ text: 'Gas: 1,247,832', x: 440, y: 58, fontSize: 12, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#4B5563' }], parentId: card })

  console.log('Created: Contract Card')
  cursorY += 124

  // ════════════════════════════════════════════════════════
  // 6. WINDOW CHROME
  // ════════════════════════════════════════════════════════
  await agent.createText({ text: 'Window Chrome', x: 0, y: cursorY, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }] })
  cursorY += 28

  const chrome = await agent.createComponent({ name: 'Window Chrome', x: 0, y: cursorY, width: 640, height: 44 })
  await agent.setFills(chrome, [{ color: '#0B0F19' }])
  await bindFill(chrome, 'bg/primary')

  const dR = await agent.createEllipse({ x: 16, y: 16, width: 12, height: 12, fills: [{ color: '#EF4444' }], parentId: chrome })
  await bindFill(dR, 'status/error')
  const dY = await agent.createEllipse({ x: 36, y: 16, width: 12, height: 12, fills: [{ color: '#F59E0B' }], parentId: chrome })
  await bindFill(dY, 'status/warning')
  const dG = await agent.createEllipse({ x: 56, y: 16, width: 12, height: 12, fills: [{ color: '#22C55E' }], parentId: chrome })
  await bindFill(dG, 'status/success')
  await agent.createText({ text: 'window-title.ts', x: 260, y: 14, fontSize: 13, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#6B7280' }], parentId: chrome })

  console.log('Created: Window Chrome')
  cursorY += 84

  // ════════════════════════════════════════════════════════
  // 7. CODE BLOCK
  // ════════════════════════════════════════════════════════
  await agent.createText({ text: 'Code Block', x: 0, y: cursorY, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }] })
  cursorY += 28

  const codeBlock = await agent.createComponent({ name: 'Code Block', x: 0, y: cursorY, width: 560, height: 180 })
  await agent.setFills(codeBlock, [{ color: '#0B0F19' }])
  await agent.setCornerRadius(codeBlock, 8)
  await agent.setStrokes(codeBlock, [{ color: '#1F2937' }], 1)
  await bindFill(codeBlock, 'bg/primary')
  await bindStroke(codeBlock, 'border/default')
  await bindAllCorners(codeBlock, 'radius/md')

  const lines = [
    { n: '1', t: 'import { FigmaAgent } from "./agent";', c: '#93C5FD' },
    { n: '2', t: 'const agent = new FigmaAgent();',       c: '#D1D5DB' },
    { n: '3', t: 'await agent.connect();',                 c: '#D1D5DB' },
    { n: '4', t: '',                                        c: '#6B7280' },
    { n: '5', t: 'const id = await agent.createFrame({',   c: '#D1D5DB' },
    { n: '6', t: '  name: "Card", width: 320',             c: '#93C5FD' },
    { n: '7', t: '});',                                     c: '#D1D5DB' },
  ]
  for (let i = 0; i < lines.length; i++) {
    const y = 16 + i * 20
    await agent.createText({ text: lines[i].n, x: 16, y, fontSize: 13, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#4B5563' }], parentId: codeBlock })
    if (lines[i].t) {
      await agent.createText({ text: lines[i].t, x: 44, y, fontSize: 13, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: lines[i].c }], parentId: codeBlock })
    }
  }

  console.log('Created: Code Block')
  cursorY += 220

  // ════════════════════════════════════════════════════════
  // 8. STATUS BAR
  // ════════════════════════════════════════════════════════
  await agent.createText({ text: 'Status Bar', x: 0, y: cursorY, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }] })
  cursorY += 28

  const statusBar = await agent.createComponent({ name: 'Status Bar', x: 0, y: cursorY, width: 860, height: 28 })
  await agent.setFills(statusBar, [{ color: '#111827' }])
  await bindFill(statusBar, 'bg/secondary')

  await agent.createText({ text: 'Chain ID: 11124', x: 16, y: 7, fontSize: 11, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#4B5563' }], parentId: statusBar })
  await agent.createText({ text: 'RPC: api.testnet.abs.xyz', x: 160, y: 7, fontSize: 11, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#4B5563' }], parentId: statusBar })
  await agent.createText({ text: 'Block: 4,218,903', x: 380, y: 7, fontSize: 11, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#4B5563' }], parentId: statusBar })
  const onlineDot = await agent.createEllipse({ x: 780, y: 10, width: 8, height: 8, fills: [{ color: '#22C55E' }], parentId: statusBar })
  await bindFill(onlineDot, 'status/success')
  await agent.createText({ text: 'Online', x: 794, y: 7, fontSize: 11, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#22C55E' }], parentId: statusBar })

  console.log('Created: Status Bar')

  // Zoom
  const page = await agent.getPage(0)
  await agent.zoomTo(page.map(n => n.id))
  await agent.notify('Component library created!')
  console.log('\nDone! 10 components with variants created.')
  agent.disconnect()
}

main().catch(console.error)
