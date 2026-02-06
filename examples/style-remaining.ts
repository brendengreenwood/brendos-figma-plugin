import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — creating remaining heading styles\n')

  const styleMap = new Map<string, string>()
  const existing = await agent.getStyles()
  for (const s of existing.textStyles) styleMap.set(s.name, s.id)

  const remaining = [
    { name: 'Display / LG',  fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fontSize: 36, lineHeight: 44 },
    { name: 'Display / MD',  fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fontSize: 28, lineHeight: 36 },
    { name: 'Display / SM',  fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fontSize: 22, lineHeight: 28 },
    { name: 'Heading / Base', fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fontSize: 18, lineHeight: 24 },
  ]

  for (const def of remaining) {
    const styleId = await agent.send('CREATE_TEXT_STYLE', def)
    styleMap.set(def.name, styleId)
    console.log(`  Created: ${def.name}`)
  }

  const fixes = [
    { id: '5:197', style: 'Display / LG' },
    { id: '5:199', style: 'Display / MD' },
    { id: '5:201', style: 'Display / SM' },
    { id: '5:203', style: 'Heading / Base' },
  ]

  for (const f of fixes) {
    await agent.send('APPLY_TEXT_STYLE', { nodeId: f.id, styleId: styleMap.get(f.style)! })
    console.log(`  Applied ${f.style} to ${f.id}`)
  }

  console.log('\nDone!')
  agent.disconnect()
}

main().catch(console.error)
