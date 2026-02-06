import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()

  const startY = 3560
  const dashW = 860
  const dashH = 520

  const headerFrame = await agent.createFrame({ name: '08 / Sample Component \u2014 CLI Dashboard', x: 0, y: startY, width: 1800, height: 40 })
  await agent.setFills(headerFrame, [{ color: '#0D0D0D' }])
  await agent.createText({ text: '08 / Sample Component \u2014 CLI Dashboard', x: 0, y: 0, fontSize: 24, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#FFFFFF' }], parentId: headerFrame })

  const dash = await agent.createFrame({ name: 'CLI Dashboard', x: 0, y: startY + 56, width: dashW, height: dashH })
  await agent.setFills(dash, [{ color: '#0B0F19' }])
  await agent.setCornerRadius(dash, 12)
  await agent.setEffects(dash, [{ type: 'DROP_SHADOW', color: { r: 0, g: 0, b: 0, a: 0.35 }, offset: { x: 0, y: 12 }, radius: 32, visible: true }])
  await agent.setStrokes(dash, [{ color: '#1F2937' }], 1)

  // Top bar
  const topBar = await agent.createFrame({ name: 'Top Bar', x: 0, y: 0, width: dashW, height: 48, parentId: dash })
  await agent.setFills(topBar, [{ color: '#111827' }])
  await agent.createEllipse({ x: 16, y: 18, width: 12, height: 12, fills: [{ color: '#EF4444' }], parentId: topBar })
  await agent.createEllipse({ x: 36, y: 18, width: 12, height: 12, fills: [{ color: '#F59E0B' }], parentId: topBar })
  await agent.createEllipse({ x: 56, y: 18, width: 12, height: 12, fills: [{ color: '#22C55E' }], parentId: topBar })
  await agent.createText({ text: 'forge deploy --zksync --broadcast', x: 280, y: 15, fontSize: 13, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#6B7280' }], parentId: topBar })

  // Sidebar
  const sidebar = await agent.createFrame({ name: 'Sidebar', x: 0, y: 48, width: 200, height: dashH - 48, parentId: dash })
  await agent.setFills(sidebar, [{ color: '#111827' }])

  const navItems = [
    { label: 'Overview',     active: false },
    { label: 'Deployments',  active: true },
    { label: 'Contracts',    active: false },
    { label: 'Transactions', active: false },
    { label: 'Events',       active: false },
    { label: 'Settings',     active: false },
  ]

  for (let i = 0; i < navItems.length; i++) {
    const item = navItems[i]
    const y = 16 + i * 36
    if (item.active) {
      await agent.createRectangle({ x: 8, y, width: 184, height: 32, cornerRadius: 8, fills: [{ color: '#1F2937' }], parentId: sidebar })
    }
    const dot = item.active ? '\u25CF' : '\u25CB'
    await agent.createText({ text: dot, x: 20, y: y + 8, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: item.active ? '#3B82F6' : '#6B7280' }], parentId: sidebar })
    await agent.createText({ text: item.label, x: 40, y: y + 7, fontSize: 14, fontFamily: 'IBM Plex Sans', fontWeight: item.active ? 'Medium' : 'Regular', fills: [{ color: item.active ? '#F9FAFB' : '#9CA3AF' }], parentId: sidebar })
  }

  // Sidebar bottom status
  const sideH = dashH - 48
  await agent.createRectangle({ x: 8, y: sideH - 80, width: 184, height: 1, fills: [{ color: '#1F2937' }], parentId: sidebar })
  await agent.createText({ text: 'NETWORK', x: 20, y: sideH - 68, fontSize: 11, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#6B7280' }], parentId: sidebar })
  await agent.createEllipse({ x: 20, y: sideH - 50, width: 8, height: 8, fills: [{ color: '#22C55E' }], parentId: sidebar })
  await agent.createText({ text: 'Abstract Testnet', x: 34, y: sideH - 53, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: '#D1D5DB' }], parentId: sidebar })

  // Main content
  const cx = 216
  const cy = 64

  await agent.createText({ text: 'Deployments', x: cx, y: cy, fontSize: 22, fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fills: [{ color: '#F9FAFB' }], parentId: dash })
  await agent.createText({ text: '3 contracts deployed to Abstract Testnet', x: cx, y: cy + 30, fontSize: 14, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: '#6B7280' }], parentId: dash })

  // Deploy button
  await agent.createRectangle({ x: dashW - 160, y: cy, width: 140, height: 36, cornerRadius: 8, fills: [{ color: '#3B82F6' }], parentId: dash })
  await agent.createText({ text: 'New Deploy', x: dashW - 132, y: cy + 9, fontSize: 14, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fills: [{ color: '#FFFFFF' }], parentId: dash })

  // Contract cards
  const contracts = [
    { name: 'TokenFactory', address: '0x7a3b...f42d', status: 'Verified', statusColor: '#22C55E', time: '2 min ago', gas: '1,247,832' },
    { name: 'StakingPool',  address: '0x9c1e...a8b3', status: 'Verified', statusColor: '#22C55E', time: '5 min ago', gas: '892,104' },
    { name: 'GovernorDAO',  address: '0x4f2a...c91e', status: 'Pending',  statusColor: '#F59E0B', time: '12 min ago', gas: '2,103,445' },
  ]

  for (let i = 0; i < contracts.length; i++) {
    const c = contracts[i]
    const cardY = cy + 76 + i * 100
    const cardW = dashW - cx - 16

    const card = await agent.createFrame({ name: 'Contract: ' + c.name, x: cx, y: cardY, width: cardW, height: 84, parentId: dash })
    await agent.setFills(card, [{ color: '#111827' }])
    await agent.setCornerRadius(card, 8)
    await agent.setStrokes(card, [{ color: '#1F2937' }], 1)

    await agent.createText({ text: c.name, x: 16, y: 12, fontSize: 16, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fills: [{ color: '#F9FAFB' }], parentId: card })
    await agent.createText({ text: c.address, x: 16, y: 34, fontSize: 13, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#6B7280' }], parentId: card })

    const badgeX = cardW - 180
    await agent.createEllipse({ x: badgeX, y: 16, width: 8, height: 8, fills: [{ color: c.statusColor }], parentId: card })
    await agent.createText({ text: c.status, x: badgeX + 14, y: 12, fontSize: 13, fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fills: [{ color: c.statusColor }], parentId: card })

    await agent.createText({ text: c.time, x: 16, y: 58, fontSize: 12, fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fills: [{ color: '#4B5563' }], parentId: card })
    await agent.createText({ text: 'Gas: ' + c.gas, x: badgeX, y: 58, fontSize: 12, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#4B5563' }], parentId: card })
  }

  // Status bar
  const statusBar = await agent.createFrame({ name: 'Status Bar', x: 0, y: dashH - 28, width: dashW, height: 28, parentId: dash })
  await agent.setFills(statusBar, [{ color: '#111827' }])
  await agent.createText({ text: 'Chain ID: 11124', x: 16, y: 7, fontSize: 11, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#4B5563' }], parentId: statusBar })
  await agent.createText({ text: 'RPC: api.testnet.abs.xyz', x: 160, y: 7, fontSize: 11, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#4B5563' }], parentId: statusBar })
  await agent.createText({ text: 'Block: 4,218,903', x: 380, y: 7, fontSize: 11, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#4B5563' }], parentId: statusBar })
  await agent.createEllipse({ x: dashW - 80, y: 10, width: 8, height: 8, fills: [{ color: '#22C55E' }], parentId: statusBar })
  await agent.createText({ text: 'Online', x: dashW - 66, y: 7, fontSize: 11, fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fills: [{ color: '#22C55E' }], parentId: statusBar })

  await agent.zoomTo([dash])
  await agent.notify('CLI Dashboard built!')
  console.log('Done!')
  agent.disconnect()
}

main().catch(console.error)
