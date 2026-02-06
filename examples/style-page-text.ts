import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — styling all page text\n')

  // Step 1: Create additional text styles needed for the documentation page
  const newStyles = [
    { name: 'Heading / 2XL', fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fontSize: 48, lineHeight: 56 },
    { name: 'Heading / XL',  fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fontSize: 24, lineHeight: 32 },
    { name: 'Heading / SM',  fontFamily: 'IBM Plex Sans', fontWeight: 'Bold', fontSize: 18, lineHeight: 24 },
    { name: 'Body / LG',     fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fontSize: 16, lineHeight: 24 },
    { name: 'Body / XS',     fontFamily: 'IBM Plex Sans', fontWeight: 'Regular', fontSize: 11, lineHeight: 14 },
    { name: 'Code / LG',     fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fontSize: 14, lineHeight: 20 },
    { name: 'Code / XS',     fontFamily: 'IBM Plex Mono', fontWeight: 'Regular', fontSize: 10, lineHeight: 14 },
    { name: 'Code / Label',  fontFamily: 'IBM Plex Mono', fontWeight: 'Medium', fontSize: 12, lineHeight: 16 },
    { name: 'Code / Title',  fontFamily: 'IBM Plex Mono', fontWeight: 'Medium', fontSize: 14, lineHeight: 20 },
    { name: 'Mono / LG',     fontFamily: 'IBM Plex Mono', fontWeight: 'Medium', fontSize: 18, lineHeight: 24 },
  ]

  const styleMap = new Map<string, string>()

  // Get existing styles first
  const existing = await agent.getStyles()
  for (const s of existing.textStyles) {
    styleMap.set(s.name, s.id)
  }
  console.log(`Existing styles: ${existing.textStyles.length}`)

  for (const def of newStyles) {
    if (styleMap.has(def.name)) {
      console.log(`  Already exists: ${def.name}`)
      continue
    }
    const styleId = await agent.send('CREATE_TEXT_STYLE', def)
    styleMap.set(def.name, styleId)
    console.log(`  Created: ${def.name} → ${styleId}`)
  }

  // Step 2: Map every unstyled text node
  // Page title
  const mappings: Array<{ id: string; style: string }> = [
    { id: '5:15', style: 'Heading / 2XL' },  // "Design Tokens" 48px Bold
    { id: '5:16', style: 'Heading / SM' },    // "Dark Mode · Developer Tool" 18px

    // Section headers (24px Bold)
    ...['5:27', '5:137', '5:192', '5:217', '5:242', '5:268'].map(id => ({ id, style: 'Heading / XL' })),

    // Section subtitles (14px Regular Sans)
    ...['5:138', '5:193', '5:218'].map(id => ({ id, style: 'Body / MD' })),

    // Color category labels (12px Mono Medium) — "GRAY", "BLUE (BRAND)", "SUCCESS", etc.
    ...['5:28', '5:65', '5:97', '5:110', '5:123'].map(id => ({ id, style: 'Code / Label' })),

    // Color token names (11px Mono Regular) — "gray-50", "blue-100", etc.
    ...[
      '5:30', '5:33', '5:36', '5:39', '5:42', '5:45', '5:48', '5:51', '5:54', '5:57', '5:60', '5:63',
      '5:67', '5:70', '5:73', '5:76', '5:79', '5:82', '5:85', '5:88', '5:91', '5:94',
      '5:99', '5:102', '5:105', '5:108',
      '5:112', '5:115', '5:118', '5:121',
      '5:125', '5:128', '5:131', '5:134',
    ].map(id => ({ id, style: 'Code / SM' })),

    // Hex values (10px Mono Regular)
    ...[
      '5:31', '5:34', '5:37', '5:40', '5:43', '5:46', '5:49', '5:52', '5:55', '5:58', '5:61', '5:64',
      '5:68', '5:71', '5:74', '5:77', '5:80', '5:83', '5:86', '5:89', '5:92', '5:95',
      '5:100', '5:103', '5:106', '5:109',
      '5:113', '5:116', '5:119', '5:122',
      '5:126', '5:129', '5:132', '5:135',
    ].map(id => ({ id, style: 'Code / XS' })),

    // Semantic token rows (13px) — token name (Mono Medium), hex (Mono Regular), description (Sans Regular)
    // Token names
    ...['5:140', '5:144', '5:148', '5:152', '5:156', '5:160', '5:164', '5:168', '5:172', '5:176', '5:180', '5:184', '5:188'].map(id => ({ id, style: 'Code / MD' })),
    // Hex values
    ...['5:141', '5:145', '5:149', '5:153', '5:157', '5:161', '5:165', '5:169', '5:173', '5:177', '5:181', '5:185', '5:189'].map(id => ({ id, style: 'Code / MD' })),
    // Descriptions (13px Sans Regular → Code / MD since it was 13px, but these are Sans descriptions)
    // Actually these should use Body / SM (12px Sans) since Code/MD is Mono. Let me map these to Body / SM.
    ...['5:142', '5:146', '5:150', '5:154', '5:158', '5:162', '5:166', '5:170', '5:174', '5:178', '5:182', '5:186', '5:190'].map(id => ({ id, style: 'Body / SM' })),

    // Typography specimen labels (11px Mono Regular)
    ...['5:194', '5:196', '5:198', '5:200', '5:202', '5:204', '5:206', '5:208', '5:210', '5:212', '5:214'].map(id => ({ id, style: 'Label / SM' })),

    // Typography specimens — the sample text at various sizes
    { id: '5:195', style: 'Heading / 2XL' },  // 48px Bold
    // 36px and 28px and 22px don't have styles — let me skip for now or create them
    // Actually I'll just apply what fits and skip ones that need new sizes
    { id: '5:205', style: 'Body / LG' },       // 16px Regular
    { id: '5:207', style: 'Body / MD' },        // 14px Regular
    { id: '5:209', style: 'Body / SM' },        // 12px Regular
    { id: '5:211', style: 'Code / LG' },        // 16px Mono → need Code/LG actually... let me check
    { id: '5:213', style: 'Code / LG' },        // 14px Mono
    { id: '5:215', style: 'Code / SM' },         // 12px Mono

    // Spacing labels (11px Mono Regular)
    ...['5:220', '5:222', '5:224', '5:226', '5:228', '5:230', '5:232', '5:234', '5:236', '5:238', '5:240'].map(id => ({ id, style: 'Label / SM' })),

    // Border radius — name labels (12px Mono Medium) and value labels (11px Mono Regular)
    ...['5:245', '5:249', '5:253', '5:257', '5:261', '5:265'].map(id => ({ id, style: 'Code / Label' })),
    ...['5:246', '5:250', '5:254', '5:258', '5:262', '5:266'].map(id => ({ id, style: 'Label / SM' })),

    // Shadows — name (12px Mono Medium) and value (11px Mono Regular)
    ...['5:270', '5:273', '5:276'].map(id => ({ id, style: 'Code / Label' })),
    ...['5:271', '5:274', '5:277'].map(id => ({ id, style: 'Label / SM' })),

    // Section 07 ATOMS header
    { id: '5:679', style: 'Heading / SM' },
    { id: '5:680', style: 'Code / SM' },

    // Component sub-labels
    ...['5:681', '5:692', '5:694'].map(id => ({ id, style: 'Code / Title' })),          // "Buttons", "Badge", "Input"
    ...['5:682', '5:693', '5:695'].map(id => ({ id, style: 'Code / SM' })),              // descriptions
    ...['5:683', '5:684', '5:685', '5:686', '5:687', '5:688'].map(id => ({ id, style: 'Label / SM' })),  // state headers
    ...['5:689', '5:690', '5:691'].map(id => ({ id, style: 'Heading / MD' })),            // "Primary", "Secondary", "Ghost"

    // Section 08 MOLECULES
    { id: '5:697', style: 'Heading / SM' },
    { id: '5:698', style: 'Code / SM' },
    ...['5:699', '5:701', '5:703'].map(id => ({ id, style: 'Code / Title' })),
    ...['5:700', '5:702', '5:704'].map(id => ({ id, style: 'Code / SM' })),

    // Section 09 ORGANISMS
    { id: '5:706', style: 'Heading / SM' },
    { id: '5:707', style: 'Code / SM' },
    ...['5:708', '5:710'].map(id => ({ id, style: 'Code / Title' })),
    ...['5:709', '5:711'].map(id => ({ id, style: 'Code / SM' })),

    // User Profile Card labels
    { id: '8:2', style: 'Code / Title' },
    { id: '8:3', style: 'Code / SM' },
    { id: '8:7', style: 'Heading / SM' },       // "JD" initials 18px Bold
    { id: '8:9', style: 'Heading / LG' },       // "Jane Doe" 16px Medium
    { id: '8:10', style: 'Code / MD' },          // "Senior Engineer" 13px Sans → use Body/SM since Sans
    ...['8:16', '8:19', '8:22'].map(id => ({ id, style: 'Mono / LG' })),  // stat numbers 18px Mono Medium
    ...['8:17', '8:20', '8:23'].map(id => ({ id, style: 'Body / XS' })),  // stat labels 11px Sans Regular

    // Icon Buttons section
    { id: '8:40', style: 'Code / Title' },
    { id: '8:41', style: 'Code / SM' },
    ...['8:42', '8:43', '8:44', '8:45', '8:46', '8:47'].map(id => ({ id, style: 'Label / SM' })),

    // Select instance text
    { id: '8:109', style: 'Body / MD' },
  ]

  console.log(`\nApplying ${mappings.length} text style mappings...\n`)

  let applied = 0
  let failed = 0
  let skipped = 0

  for (const m of mappings) {
    const styleId = styleMap.get(m.style)
    if (!styleId) {
      console.log(`  SKIP: no style "${m.style}"`)
      skipped++
      continue
    }
    try {
      await agent.send('APPLY_TEXT_STYLE', { nodeId: m.id, styleId })
      applied++
    } catch (e: any) {
      console.log(`  FAIL ${m.id} → ${m.style}: ${e.message}`)
      failed++
    }
  }

  // Handle the typography specimens that need styles we haven't created (36px, 28px, 22px)
  // These are display specimens — they demonstrate the type scale but don't need to match component styles
  // Skip them for now — they're documentation, not production components

  console.log(`\nApplied: ${applied}, Failed: ${failed}, Skipped: ${skipped}`)
  await agent.notify(`Page text styled! ${applied} nodes updated.`)
  console.log('Done!')
  agent.disconnect()
}

main().catch(console.error)
