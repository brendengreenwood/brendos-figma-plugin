import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()
  console.log('Connected')

  // ── Clean up duplicates ──
  const pageTitles = await agent.findNodes({ name: 'Page Title' })
  if (pageTitles.length > 1) {
    for (let i = 1; i < pageTitles.length; i++) {
      try { await agent.deleteNode(pageTitles[i].id) } catch {}
    }
    console.log(`Removed ${pageTitles.length - 1} duplicate Page Title frames`)
  }

  const colorPrimDups = await agent.findNodes({ name: 'Color Primitives' })
  for (const n of colorPrimDups) {
    try { await agent.deleteNode(n.id) } catch {}
  }
  if (colorPrimDups.length > 0) console.log(`Removed ${colorPrimDups.length} old "Color Primitives" frame(s)`)

  // ── Get current state ──
  const page = await agent.getPage(0)
  console.log(`\nPage has ${page.length} top-level nodes`)

  // ── Define the desired layout order ──
  // Design token sections keep their existing positions (0-2860)
  // Component library starts at 2960 with this order:
  const componentOrder = [
    '07 / Component Library',
    'Button Components',
    'Primary',       // text labels
    'Button / Primary',
    'Secondary',
    'Button / Secondary',
    'Ghost',
    'Button / Ghost',
    'Status Badges',
    'Badge / Success',
    'Badge / Warning',
    'Badge / Error',
    'Nav Items',
    'Nav Item / Default',
    'Nav Item / Active',
    'Input Fields',
    'Input / Default',
    'Input / Focused',
    'Contract Card',
    'Window Chrome',
    'Code Block',
    'Status Bar',
  ]

  // ── Reposition component library section ──
  // The buttons section header + column headers + 3 rows of component sets
  // Then remaining components follow below

  const sectionStart = 2960
  let y = sectionStart

  // Map nodes by name for lookup
  const nodeMap = new Map<string, any>()
  for (const n of page) {
    const existing = nodeMap.get(n.name)
    if (!existing) {
      nodeMap.set(n.name, n)
    }
  }

  // 07 / Component Library header stays at 2960
  const libHeader = nodeMap.get('07 / Component Library')
  if (libHeader) {
    await agent.move(libHeader.id, 0, y)
    console.log(`  ${libHeader.name} -> y=${y}`)
    y += 80
  }

  // Button Components section header
  const btnSection = nodeMap.get('Button Components')
  if (btnSection) {
    await agent.move(btnSection.id, 0, y)
    console.log(`  ${btnSection.name} -> y=${y}`)
    y += 52
  }

  // Column headers (Default, Hover, Active, Focus, Disabled, Loading)
  const colHeaders = page.filter((n: any) =>
    n.type === 'TEXT' &&
    ['Default', 'Hover', 'Active', 'Focus', 'Disabled', 'Loading'].includes(n.name)
  )
  for (const h of colHeaders) {
    await agent.move(h.id, h.x, y)
  }
  if (colHeaders.length > 0) {
    console.log(`  Column headers -> y=${y}`)
    y += 24
  }

  // Row labels and component sets
  const buttonTypes = ['Primary', 'Secondary', 'Ghost']
  for (const bt of buttonTypes) {
    // Row label
    const labelNodes = page.filter((n: any) => n.type === 'TEXT' && n.name === bt)
    for (const label of labelNodes) {
      await agent.move(label.id, 0, y + 12)
    }

    // Component Set
    const setName = `Button / ${bt}`
    const setNodes = page.filter((n: any) => n.name === setName && n.type === 'COMPONENT_SET')
    for (const set of setNodes) {
      await agent.move(set.id, 120, y)
      console.log(`  ${set.name} -> y=${y}`)
    }
    y += 80
  }

  y += 32  // gap between button section and next section

  // ── Badges Section ──
  const badgeLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Status Badges')
  if (badgeLabel) {
    await agent.move(badgeLabel.id, 0, y)
    console.log(`  Status Badges label -> y=${y}`)
    y += 28
  }
  const badges = ['Badge / Success', 'Badge / Warning', 'Badge / Error']
  const badgeSpacing = [0, 150, 300]
  for (let i = 0; i < badges.length; i++) {
    const n = page.find((n: any) => n.name === badges[i])
    if (n) {
      await agent.move(n.id, badgeSpacing[i], y)
    }
  }
  if (badges.length) y += 68

  // ── Nav Items Section ──
  const navLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Nav Items')
  if (navLabel) {
    await agent.move(navLabel.id, 0, y)
    console.log(`  Nav Items label -> y=${y}`)
    y += 28
  }
  const navDef = page.find((n: any) => n.name === 'Nav Item / Default')
  const navAct = page.find((n: any) => n.name === 'Nav Item / Active')
  if (navDef) await agent.move(navDef.id, 0, y)
  if (navAct) await agent.move(navAct.id, 200, y)
  y += 76

  // ── Input Fields Section ──
  const inputLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Input Fields')
  if (inputLabel) {
    await agent.move(inputLabel.id, 0, y)
    console.log(`  Input Fields label -> y=${y}`)
    y += 28
  }
  const inputDef = page.find((n: any) => n.name === 'Input / Default')
  const inputFoc = page.find((n: any) => n.name === 'Input / Focused')
  if (inputDef) await agent.move(inputDef.id, 0, y)
  if (inputFoc) await agent.move(inputFoc.id, 320, y)
  y += 80

  // ── Contract Card Section ──
  const cardLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Contract Card')
  const cardComp = page.find((n: any) => n.name === 'Contract Card' && n.type === 'COMPONENT')
  if (cardLabel) {
    await agent.move(cardLabel.id, 0, y)
    console.log(`  Contract Card label -> y=${y}`)
    y += 28
  }
  if (cardComp) {
    await agent.move(cardComp.id, 0, y)
    y += 124
  }

  // ── Window Chrome Section ──
  const chromeLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Window Chrome')
  const chromeComp = page.find((n: any) => n.name === 'Window Chrome' && n.type === 'COMPONENT')
  if (chromeLabel) {
    await agent.move(chromeLabel.id, 0, y)
    console.log(`  Window Chrome label -> y=${y}`)
    y += 28
  }
  if (chromeComp) {
    await agent.move(chromeComp.id, 0, y)
    y += 84
  }

  // ── Code Block Section ──
  const codeLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Code Block')
  const codeComp = page.find((n: any) => n.name === 'Code Block' && n.type === 'COMPONENT')
  if (codeLabel) {
    await agent.move(codeLabel.id, 0, y)
    console.log(`  Code Block label -> y=${y}`)
    y += 28
  }
  if (codeComp) {
    await agent.move(codeComp.id, 0, y)
    y += 220
  }

  // ── Status Bar Section ──
  const statusLabel = page.find((n: any) => n.type === 'TEXT' && n.name === 'Status Bar')
  const statusComp = page.find((n: any) => n.name === 'Status Bar' && n.type === 'COMPONENT')
  if (statusLabel) {
    await agent.move(statusLabel.id, 0, y)
    console.log(`  Status Bar label -> y=${y}`)
    y += 28
  }
  if (statusComp) {
    await agent.move(statusComp.id, 0, y)
    y += 68
  }

  console.log(`\nPage organized. Component library spans y=${sectionStart} to y=${y}`)

  const finalPage = await agent.getPage(0)
  await agent.zoomTo(finalPage.map((n: any) => n.id))
  await agent.notify('Page reorganized!')
  agent.disconnect()
}

main().catch(console.error)
