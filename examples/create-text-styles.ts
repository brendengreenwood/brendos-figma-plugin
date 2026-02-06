import { FigmaAgent } from '../server/agent-client.js'

interface TextStyleDef {
  name: string
  fontFamily: string
  fontWeight: string
  fontSize: number
  lineHeight: number
}

const TEXT_STYLES: TextStyleDef[] = [
  { name: 'Heading / LG',    fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fontSize: 16, lineHeight: 24 },
  { name: 'Heading / MD',    fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fontSize: 14, lineHeight: 20 },

  { name: 'Body / MD',       fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fontSize: 14, lineHeight: 20 },
  { name: 'Body / SM',       fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fontSize: 12, lineHeight: 16 },

  { name: 'Label / MD',      fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fontSize: 12, lineHeight: 16 },
  { name: 'Label / SM',      fontFamily: 'IBM Plex Sans', fontWeight: 'Medium', fontSize: 11, lineHeight: 14 },

  { name: 'Code / MD',       fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fontSize: 13, lineHeight: 18 },
  { name: 'Code / SM',       fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fontSize: 12, lineHeight: 16 },
]

// Map each text node to the correct style based on context
interface TextNodeMapping {
  nodeId: string
  styleName: string
}

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — creating text styles and applying to components\n')

  // Step 1: Create all text styles
  const styleMap = new Map<string, string>()

  for (const def of TEXT_STYLES) {
    const styleId = await agent.send('CREATE_TEXT_STYLE', {
      name: def.name,
      fontFamily: def.fontFamily,
      fontWeight: def.fontWeight,
      fontSize: def.fontSize,
      lineHeight: def.lineHeight,
    })
    styleMap.set(def.name, styleId)
    console.log(`Created: ${def.name} → ${styleId}`)
  }

  // Step 2: Build the full mapping of every text node to its style
  // Based on the audit results and component context
  const mappings: TextNodeMapping[] = [
    // === Atoms / Button / Primary — all "Button Label" text, 14px Medium on blue ===
    // These are button labels that should be Heading/MD (medium weight, 14px)
    ...[
      '5:562', '5:564', '5:566', '5:568', '5:570',
    ].map(id => ({ nodeId: id, styleName: 'Heading / MD' })),
    // Loading text
    { nodeId: '5:572', styleName: 'Body / MD' },

    // === Atoms / Button / Secondary ===
    ...[
      '5:576', '5:578', '5:580', '5:582', '5:584',
    ].map(id => ({ nodeId: id, styleName: 'Heading / MD' })),
    { nodeId: '5:586', styleName: 'Body / MD' },

    // === Atoms / Button / Ghost ===
    ...[
      '5:590', '5:592', '5:594', '5:596', '5:598',
    ].map(id => ({ nodeId: id, styleName: 'Heading / MD' })),
    { nodeId: '5:600', styleName: 'Body / MD' },

    // === Atoms / Badge — 12px status labels ===
    { nodeId: '5:605', styleName: 'Label / MD' },
    { nodeId: '5:608', styleName: 'Label / MD' },
    { nodeId: '5:611', styleName: 'Label / MD' },

    // === Molecules / Nav Item ===
    // Icons (○, ●) at 12px
    { nodeId: '5:615', styleName: 'Body / SM' },
    { nodeId: '5:618', styleName: 'Body / SM' },
    { nodeId: '5:621', styleName: 'Body / SM' },
    // Labels at 14px
    { nodeId: '5:616', styleName: 'Body / MD' },
    { nodeId: '5:619', styleName: 'Body / MD' },
    { nodeId: '5:622', styleName: 'Body / MD' },

    // === Atoms / Input — 14px placeholder/value ===
    { nodeId: '5:626', styleName: 'Body / MD' },
    { nodeId: '5:628', styleName: 'Body / MD' },
    { nodeId: '5:630', styleName: 'Body / MD' },
    { nodeId: '5:632', styleName: 'Body / MD' },

    // === Organisms / Contract Card ===
    // Title (16px) — all 3 states
    ...['5:636', '5:643', '5:650'].map(id => ({ nodeId: id, styleName: 'Heading / LG' })),
    // Address (13px mono) — all 3 states
    ...['5:637', '5:644', '5:651'].map(id => ({ nodeId: id, styleName: 'Code / MD' })),
    // Badge text "Verified" (13px) — all 3 states
    ...['5:639', '5:646', '5:653'].map(id => ({ nodeId: id, styleName: 'Code / MD' })),
    // Meta text "2 min ago", "Gas: ..." (12px) — all 3 states
    ...['5:640', '5:641', '5:647', '5:648', '5:654', '5:655'].map(id => ({ nodeId: id, styleName: 'Body / SM' })),

    // === Atoms / Select — 14px ===
    { nodeId: '8:115', styleName: 'Body / MD' },
    { nodeId: '8:120', styleName: 'Body / MD' },
    { nodeId: '8:125', styleName: 'Body / MD' },
    { nodeId: '8:130', styleName: 'Body / MD' },

    // === Molecules / Window Chrome — 13px mono title ===
    { nodeId: '5:528', styleName: 'Code / MD' },

    // === Organisms / Code Block — all 13px mono ===
    ...[
      '5:531', '5:532', '5:533', '5:534', '5:535', '5:536',
      '5:537', '5:538', '5:539', '5:540', '5:541', '5:542', '5:543',
    ].map(id => ({ nodeId: id, styleName: 'Code / MD' })),

    // === Molecules / Status Bar — 11px ===
    ...['5:546', '5:547', '5:548', '5:550'].map(id => ({ nodeId: id, styleName: 'Label / SM' })),
  ]

  // Step 3: Apply all styles
  console.log(`\nApplying ${mappings.length} text style mappings...\n`)

  let applied = 0
  let failed = 0

  for (const m of mappings) {
    const styleId = styleMap.get(m.styleName)
    if (!styleId) {
      console.log(`  SKIP: style "${m.styleName}" not found`)
      failed++
      continue
    }
    try {
      await agent.send('APPLY_TEXT_STYLE', { nodeId: m.nodeId, styleId })
      applied++
    } catch (e: any) {
      console.log(`  FAIL ${m.nodeId} → ${m.styleName}: ${e.message}`)
      failed++
    }
  }

  console.log(`\nApplied: ${applied}/${mappings.length}`)
  if (failed > 0) console.log(`Failed: ${failed}`)

  await agent.notify(`Text styles: ${TEXT_STYLES.length} styles created, ${applied} nodes styled!`)
  console.log('Done!')
  agent.disconnect()
}

main().catch(console.error)
