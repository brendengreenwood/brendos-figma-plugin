import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()
  console.log('Connected — reorganizing into columns')

  const page = await agent.getPage(0)
  const GAP = 32
  const COL_GAP = 200
  const TOP_Y = 0

  // Column X positions
  const COL_TOKENS = 0
  const COL_ATOMS = 2000
  const COL_MOLECULES = 4200
  const COL_ORGANISMS = 5800

  // ════════════════════════════════════════
  // COLUMN 1: TOKENS (stays at x=0)
  // ════════════════════════════════════════
  // Tokens are already at x=0, just make sure they're tidy
  const tokenSections = [
    'Page Title',
    '01 / Color Primitives',
    'Status Colors',
    '02 / Semantic Tokens',
    '03 / Typography',
    '04 / Spacing',
    '05 / Border Radius',
    '06 / Shadows',
  ]
  console.log('Tokens: staying at x=0')

  // ════════════════════════════════════════
  // COLUMN 2: ATOMS (x=2000)
  // ════════════════════════════════════════
  let atomY = TOP_Y

  // Section header
  const atomsHeader = page.find((n: any) => n.name === '07 / Atoms')
  if (atomsHeader) {
    await agent.move(atomsHeader.id, COL_ATOMS, atomY)
    await agent.resize(atomsHeader.id, 1800, 56)
  }
  atomY += 72

  // Buttons subsection
  const btnLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Buttons')
  const btnSublabel = page.find((n: any) => n.type === 'TEXT' && n.name === '3 types \u00D7 6 states')
  if (btnLabel) await agent.move(btnLabel.id, COL_ATOMS, atomY)
  if (btnSublabel) await agent.move(btnSublabel.id, COL_ATOMS + 200, atomY + 2)
  atomY += 24

  // Button column headers
  const colHeaders = ['Default', 'Hover', 'Active', 'Focus', 'Disabled', 'Loading']
  const btnColHeaders = page.filter((n: any) =>
    n.type === 'TEXT' && colHeaders.includes(n.name) && n.y < 3200
  )
  const wideColWidth = 200
  const wideColGap = 20
  for (let i = 0; i < btnColHeaders.length; i++) {
    const h = btnColHeaders[i]
    const colIndex = colHeaders.indexOf(h.name)
    if (colIndex >= 0) {
      await agent.move(h.id, COL_ATOMS + 120 + colIndex * (wideColWidth + wideColGap), atomY)
    }
  }
  atomY += 20

  // Button rows
  const btnTypes = ['Primary', 'Secondary', 'Ghost']
  for (const bt of btnTypes) {
    const rowLabel = page.find((n: any) => n.type === 'TEXT' && n.name === bt)
    if (rowLabel) await agent.move(rowLabel.id, COL_ATOMS, atomY + 12)

    const setName = 'Atoms / Button / ' + bt
    const set = page.find((n: any) => n.name === setName && n.type === 'COMPONENT_SET')
    if (set) {
      await agent.move(set.id, COL_ATOMS + 120, atomY)
      console.log('  ' + setName + ' -> x=' + COL_ATOMS + ' y=' + atomY)
    }
    atomY += 72
  }
  atomY += GAP

  // Badge
  const badgeLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Badge')
  const badgeSub = page.find((n: any) => n.type === 'TEXT' && n.name === '3 status variants')
  if (badgeLabel) await agent.move(badgeLabel.id, COL_ATOMS, atomY)
  if (badgeSub) await agent.move(badgeSub.id, COL_ATOMS + 200, atomY + 2)
  atomY += 24

  const badgeSet = page.find((n: any) => n.name === 'Atoms / Badge' && n.type === 'COMPONENT_SET')
  if (badgeSet) {
    await agent.move(badgeSet.id, COL_ATOMS, atomY)
    console.log('  Badge -> y=' + atomY)
    atomY += badgeSet.height + GAP
  }

  // Input
  const inputLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Input')
  const inputSub = page.find((n: any) => n.type === 'TEXT' && n.name === '4 states: default, focused, error, disabled')
  if (inputLabel) await agent.move(inputLabel.id, COL_ATOMS, atomY)
  if (inputSub) await agent.move(inputSub.id, COL_ATOMS + 200, atomY + 2)
  atomY += 24

  const inputSet = page.find((n: any) => n.name === 'Atoms / Input' && n.type === 'COMPONENT_SET')
  if (inputSet) {
    await agent.move(inputSet.id, COL_ATOMS, atomY)
    console.log('  Input -> y=' + atomY)
    atomY += inputSet.height + GAP
  }

  // Icon Buttons
  const iconBtnLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Icon Buttons')
  const iconBtnSub = page.find((n: any) => n.type === 'TEXT' && n.name === '6 states, geometric icons from primitives')
  if (iconBtnLabel) await agent.move(iconBtnLabel.id, COL_ATOMS, atomY)
  if (iconBtnSub) await agent.move(iconBtnSub.id, COL_ATOMS + 200, atomY + 2)
  atomY += 24

  // Icon button column headers
  const iconColHeaders = page.filter((n: any) =>
    n.type === 'TEXT' && colHeaders.includes(n.name) && n.y > 3400
  )
  const iconColWidth = 60
  const iconColGap = 16
  for (const h of iconColHeaders) {
    const colIndex = colHeaders.indexOf(h.name)
    if (colIndex >= 0) {
      await agent.move(h.id, COL_ATOMS + colIndex * (iconColWidth + iconColGap), atomY)
    }
  }
  atomY += 20

  const iconPrimarySet = page.find((n: any) => n.name === 'Atoms / Button / Icon Primary' && n.type === 'COMPONENT_SET')
  if (iconPrimarySet) {
    await agent.move(iconPrimarySet.id, COL_ATOMS, atomY)
    console.log('  Icon Primary -> y=' + atomY)
    atomY += iconPrimarySet.height + 16
  }

  const iconGhostSet = page.find((n: any) => n.name === 'Atoms / Button / Icon Ghost' && n.type === 'COMPONENT_SET')
  if (iconGhostSet) {
    await agent.move(iconGhostSet.id, COL_ATOMS, atomY)
    console.log('  Icon Ghost -> y=' + atomY)
    atomY += iconGhostSet.height + GAP
  }

  console.log('Atoms column ends at y=' + atomY)

  // ════════════════════════════════════════
  // COLUMN 3: MOLECULES (x=4200)
  // ════════════════════════════════════════
  let molY = TOP_Y

  const molHeader = page.find((n: any) => n.name === '08 / Molecules')
  if (molHeader) {
    await agent.move(molHeader.id, COL_MOLECULES, molY)
    await agent.resize(molHeader.id, 1400, 56)
  }
  molY += 72

  // Nav Item
  const navLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Nav Item')
  const navSub = page.find((n: any) => n.type === 'TEXT' && n.name === '3 states: default, hover, active')
  if (navLabel) await agent.move(navLabel.id, COL_MOLECULES, molY)
  if (navSub) await agent.move(navSub.id, COL_MOLECULES + 200, molY + 2)
  molY += 24

  const navSet = page.find((n: any) => n.name === 'Molecules / Nav Item' && n.type === 'COMPONENT_SET')
  if (navSet) {
    await agent.move(navSet.id, COL_MOLECULES, molY)
    console.log('  Nav Item -> x=' + COL_MOLECULES + ' y=' + molY)
    molY += navSet.height + GAP
  }

  // Window Chrome
  const chromeLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Window Chrome')
  const chromeSub = page.find((n: any) => n.type === 'TEXT' && n.name === 'Traffic light dots + title bar')
  if (chromeLabel) await agent.move(chromeLabel.id, COL_MOLECULES, molY)
  if (chromeSub) await agent.move(chromeSub.id, COL_MOLECULES + 200, molY + 2)
  molY += 24

  const chromeComp = page.find((n: any) => n.name === 'Molecules / Window Chrome' && n.type === 'COMPONENT')
  if (chromeComp) {
    await agent.move(chromeComp.id, COL_MOLECULES, molY)
    console.log('  Window Chrome -> y=' + molY)
    molY += chromeComp.height + GAP
  }

  // Status Bar
  const statusLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Status Bar')
  const statusSub = page.find((n: any) => n.type === 'TEXT' && n.name === 'Chain info + connection status')
  if (statusLabel) await agent.move(statusLabel.id, COL_MOLECULES, molY)
  if (statusSub) await agent.move(statusSub.id, COL_MOLECULES + 200, molY + 2)
  molY += 24

  const statusComp = page.find((n: any) => n.name === 'Molecules / Status Bar' && n.type === 'COMPONENT')
  if (statusComp) {
    await agent.move(statusComp.id, COL_MOLECULES, molY)
    console.log('  Status Bar -> y=' + molY)
    molY += statusComp.height + GAP
  }

  console.log('Molecules column ends at y=' + molY)

  // ════════════════════════════════════════
  // COLUMN 4: ORGANISMS (x=5800)
  // ════════════════════════════════════════
  let orgY = TOP_Y

  const orgHeader = page.find((n: any) => n.name === '09 / Organisms')
  if (orgHeader) {
    await agent.move(orgHeader.id, COL_ORGANISMS, orgY)
    await agent.resize(orgHeader.id, 1400, 56)
  }
  orgY += 72

  // Contract Card
  const cardLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Contract Card')
  const cardSub = page.find((n: any) => n.type === 'TEXT' && n.name === '3 states: default, hover, selected')
  if (cardLabel) await agent.move(cardLabel.id, COL_ORGANISMS, orgY)
  if (cardSub) await agent.move(cardSub.id, COL_ORGANISMS + 200, orgY + 2)
  orgY += 24

  const cardSet = page.find((n: any) => n.name === 'Organisms / Contract Card' && n.type === 'COMPONENT_SET')
  if (cardSet) {
    await agent.move(cardSet.id, COL_ORGANISMS, orgY)
    console.log('  Contract Card -> x=' + COL_ORGANISMS + ' y=' + orgY)
    orgY += cardSet.height + GAP
  }

  // Code Block
  const codeLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Code Block')
  const codeSub = page.find((n: any) => n.type === 'TEXT' && n.name === 'Syntax-highlighted code display')
  if (codeLabel) await agent.move(codeLabel.id, COL_ORGANISMS, orgY)
  if (codeSub) await agent.move(codeSub.id, COL_ORGANISMS + 200, orgY + 2)
  orgY += 24

  const codeComp = page.find((n: any) => n.name === 'Organisms / Code Block' && n.type === 'COMPONENT')
  if (codeComp) {
    await agent.move(codeComp.id, COL_ORGANISMS, orgY)
    console.log('  Code Block -> y=' + orgY)
    orgY += codeComp.height + GAP
  }

  // User Profile Card
  const profileLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'User Profile Card')
  const profileSub = page.find((n: any) => n.type === 'TEXT' && n.name === 'Organism \u2014 uses Badge, Button, Icon atom instances')
  if (profileLabel) await agent.move(profileLabel.id, COL_ORGANISMS, orgY)
  if (profileSub) await agent.move(profileSub.id, COL_ORGANISMS + 200, orgY + 2)
  orgY += 24

  const profileCard = page.find((n: any) => n.name === 'Organisms / User Profile Card')
  if (profileCard) {
    await agent.move(profileCard.id, COL_ORGANISMS, orgY)
    console.log('  User Profile Card -> y=' + orgY)
    orgY += profileCard.height + GAP
  }

  console.log('Organisms column ends at y=' + orgY)

  console.log('\nColumn layout:')
  console.log('  Tokens:    x=0')
  console.log('  Atoms:     x=' + COL_ATOMS)
  console.log('  Molecules: x=' + COL_MOLECULES)
  console.log('  Organisms: x=' + COL_ORGANISMS)

  const finalPage = await agent.getPage(0)
  await agent.zoomTo(finalPage.map((n: any) => n.id))
  await agent.notify('Column layout applied!')
  console.log('Done!')
  agent.disconnect()
}

main().catch(console.error)
