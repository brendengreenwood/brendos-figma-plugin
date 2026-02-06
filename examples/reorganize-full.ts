import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()
  console.log('Connected — reorganizing page + fixing icon button padding')

  // ── Fix icon button padding first ──
  const iconPrimarySets = await agent.findNodes({ name: 'Atoms / Button / Icon Primary' })
  const iconGhostSets = await agent.findNodes({ name: 'Atoms / Button / Icon Ghost' })
  const allIconSets = [...iconPrimarySets, ...iconGhostSets].filter((n: any) => n.type === 'COMPONENT_SET')

  for (const set of allIconSets) {
    const deep = await agent.getNode(set.id, 2)
    if (!deep.children) continue
    for (const variant of deep.children) {
      if (variant.type !== 'COMPONENT') continue
      // Re-apply auto-layout with proper padding
      await agent.createAutoLayout(variant.id, 'HORIZONTAL', 0, { top: 10, right: 10, bottom: 10, left: 10 })
      await agent.send('SET_LAYOUT_ALIGN', {
        nodeId: variant.id,
        primaryAxisAlignItems: 'CENTER',
        counterAxisAlignItems: 'CENTER',
        primaryAxisSizingMode: 'FIXED',
        counterAxisSizingMode: 'FIXED',
      })
    }
    console.log('Fixed padding: ' + set.name)
  }

  // ── Reorganize page layout ──
  const page = await agent.getPage(0)
  const GAP = 32

  // Design tokens (01-06) stay at their current positions (y=0 to y=2860)
  // Component library starts at y=2960

  let y = 2960

  // ─── 07 / ATOMS ───
  const atomsHeader = page.find((n: any) => n.name === '07 / Atoms')
  if (atomsHeader) {
    await agent.move(atomsHeader.id, 0, y)
    console.log('07 / Atoms -> y=' + y)
  }
  y += 72

  // Buttons subsection label
  const btnLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Buttons')
  const btnSublabel = page.find((n: any) => n.type === 'TEXT' && n.name === '3 types \u00D7 6 states')
  if (btnLabel) await agent.move(btnLabel.id, 0, y)
  if (btnSublabel) await agent.move(btnSublabel.id, 200, y + 2)
  y += 24

  // Button column headers
  const colHeaders = ['Default', 'Hover', 'Active', 'Focus', 'Disabled', 'Loading']
  const wideColWidth = 200
  const wideColGap = 20
  // Find these text nodes that are button column headers (at x >= 120)
  const btnColHeaders = page.filter((n: any) =>
    n.type === 'TEXT' && colHeaders.includes(n.name) && n.x >= 100 && n.y < 3200
  )
  for (const h of btnColHeaders) {
    await agent.move(h.id, h.x, y)
  }
  y += 20

  // Button rows: Primary, Secondary, Ghost
  const btnTypes = ['Primary', 'Secondary', 'Ghost']
  for (const bt of btnTypes) {
    const rowLabel = page.find((n: any) => n.type === 'TEXT' && n.name === bt)
    if (rowLabel) await agent.move(rowLabel.id, 0, y + 12)

    const setName = 'Atoms / Button / ' + bt
    const set = page.find((n: any) => n.name === setName && n.type === 'COMPONENT_SET')
    if (set) {
      await agent.move(set.id, 120, y)
      console.log('  ' + setName + ' -> y=' + y)
    }
    y += 72
  }

  y += GAP

  // Badge
  const badgeLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Badge')
  const badgeSub = page.find((n: any) => n.type === 'TEXT' && n.name === '3 status variants')
  if (badgeLabel) await agent.move(badgeLabel.id, 0, y)
  if (badgeSub) await agent.move(badgeSub.id, 200, y + 2)
  y += 24

  const badgeSet = page.find((n: any) => n.name === 'Atoms / Badge' && n.type === 'COMPONENT_SET')
  if (badgeSet) {
    await agent.move(badgeSet.id, 0, y)
    console.log('  Badge -> y=' + y)
    y += badgeSet.height + GAP
  }

  // Input
  const inputLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Input')
  const inputSub = page.find((n: any) => n.type === 'TEXT' && n.name === '4 states: default, focused, error, disabled')
  if (inputLabel) await agent.move(inputLabel.id, 0, y)
  if (inputSub) await agent.move(inputSub.id, 200, y + 2)
  y += 24

  const inputSet = page.find((n: any) => n.name === 'Atoms / Input' && n.type === 'COMPONENT_SET')
  if (inputSet) {
    await agent.move(inputSet.id, 0, y)
    console.log('  Input -> y=' + y)
    y += inputSet.height + GAP
  }

  // Icon Buttons
  const iconBtnLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Icon Buttons')
  const iconBtnSub = page.find((n: any) => n.type === 'TEXT' && n.name === '6 states, geometric icons from primitives')
  if (iconBtnLabel) await agent.move(iconBtnLabel.id, 0, y)
  if (iconBtnSub) await agent.move(iconBtnSub.id, 200, y + 2)
  y += 24

  // Icon button column headers
  const iconColWidth = 60
  const iconColGap = 16
  const iconColHeaders = page.filter((n: any) =>
    n.type === 'TEXT' && colHeaders.includes(n.name) && n.x < 100 && n.y > 3400
  )
  for (const h of iconColHeaders) {
    await agent.move(h.id, h.x, y)
  }
  y += 20

  const iconPrimarySet = page.find((n: any) => n.name === 'Atoms / Button / Icon Primary' && n.type === 'COMPONENT_SET')
  if (iconPrimarySet) {
    await agent.move(iconPrimarySet.id, 0, y)
    console.log('  Icon Primary -> y=' + y)
    y += iconPrimarySet.height + 16
  }

  const iconGhostSet = page.find((n: any) => n.name === 'Atoms / Button / Icon Ghost' && n.type === 'COMPONENT_SET')
  if (iconGhostSet) {
    await agent.move(iconGhostSet.id, 0, y)
    console.log('  Icon Ghost -> y=' + y)
    y += iconGhostSet.height + GAP
  }

  y += 24

  // ─── 08 / MOLECULES ───
  const molHeader = page.find((n: any) => n.name === '08 / Molecules')
  if (molHeader) {
    await agent.move(molHeader.id, 0, y)
    console.log('08 / Molecules -> y=' + y)
  }
  y += 72

  // Nav Item
  const navLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Nav Item')
  const navSub = page.find((n: any) => n.type === 'TEXT' && n.name === '3 states: default, hover, active')
  if (navLabel) await agent.move(navLabel.id, 0, y)
  if (navSub) await agent.move(navSub.id, 200, y + 2)
  y += 24

  const navSet = page.find((n: any) => n.name === 'Molecules / Nav Item' && n.type === 'COMPONENT_SET')
  if (navSet) {
    await agent.move(navSet.id, 0, y)
    console.log('  Nav Item -> y=' + y)
    y += navSet.height + GAP
  }

  // Window Chrome
  const chromeLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Window Chrome')
  const chromeSub = page.find((n: any) => n.type === 'TEXT' && n.name === 'Traffic light dots + title bar')
  if (chromeLabel) await agent.move(chromeLabel.id, 0, y)
  if (chromeSub) await agent.move(chromeSub.id, 200, y + 2)
  y += 24

  const chromeComp = page.find((n: any) => n.name === 'Molecules / Window Chrome' && n.type === 'COMPONENT')
  if (chromeComp) {
    await agent.move(chromeComp.id, 0, y)
    console.log('  Window Chrome -> y=' + y)
    y += chromeComp.height + GAP
  }

  // Status Bar
  const statusLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Status Bar')
  const statusSub = page.find((n: any) => n.type === 'TEXT' && n.name === 'Chain info + connection status')
  if (statusLabel) await agent.move(statusLabel.id, 0, y)
  if (statusSub) await agent.move(statusSub.id, 200, y + 2)
  y += 24

  const statusComp = page.find((n: any) => n.name === 'Molecules / Status Bar' && n.type === 'COMPONENT')
  if (statusComp) {
    await agent.move(statusComp.id, 0, y)
    console.log('  Status Bar -> y=' + y)
    y += statusComp.height + GAP
  }

  y += 24

  // ─── 09 / ORGANISMS ───
  const orgHeader = page.find((n: any) => n.name === '09 / Organisms')
  if (orgHeader) {
    await agent.move(orgHeader.id, 0, y)
    console.log('09 / Organisms -> y=' + y)
  }
  y += 72

  // Contract Card
  const cardLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Contract Card')
  const cardSub = page.find((n: any) => n.type === 'TEXT' && n.name === '3 states: default, hover, selected')
  if (cardLabel) await agent.move(cardLabel.id, 0, y)
  if (cardSub) await agent.move(cardSub.id, 200, y + 2)
  y += 24

  const cardSet = page.find((n: any) => n.name === 'Organisms / Contract Card' && n.type === 'COMPONENT_SET')
  if (cardSet) {
    await agent.move(cardSet.id, 0, y)
    console.log('  Contract Card -> y=' + y)
    y += cardSet.height + GAP
  }

  // Code Block
  const codeLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Code Block')
  const codeSub = page.find((n: any) => n.type === 'TEXT' && n.name === 'Syntax-highlighted code display')
  if (codeLabel) await agent.move(codeLabel.id, 0, y)
  if (codeSub) await agent.move(codeSub.id, 200, y + 2)
  y += 24

  const codeComp = page.find((n: any) => n.name === 'Organisms / Code Block' && n.type === 'COMPONENT')
  if (codeComp) {
    await agent.move(codeComp.id, 0, y)
    console.log('  Code Block -> y=' + y)
    y += codeComp.height + GAP
  }

  // User Profile Card
  const profileLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'User Profile Card')
  const profileSub = page.find((n: any) => n.type === 'TEXT' && n.name === 'Organism \u2014 uses Badge, Button, Icon atom instances')
  if (profileLabel) await agent.move(profileLabel.id, 0, y)
  if (profileSub) await agent.move(profileSub.id, 200, y + 2)
  y += 24

  const profileCard = page.find((n: any) => n.name === 'Organisms / User Profile Card' && n.type === 'FRAME')
  if (profileCard) {
    await agent.move(profileCard.id, 0, y)
    console.log('  User Profile Card -> y=' + y)
    y += profileCard.height + GAP
  }

  console.log('\nPage ends at y=' + y)

  const finalPage = await agent.getPage(0)
  await agent.zoomTo(finalPage.map((n: any) => n.id))
  await agent.notify('Page reorganized! No overlaps.')
  console.log('Done!')
  agent.disconnect()
}

main().catch(console.error)
