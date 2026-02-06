import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 60_000 })
  await agent.connect()
  console.log('Fixing white token and icon fills\n')

  const allVars = await agent.send('FIND_VARIABLES', {})
  const varByName = new Map<string, string>()
  const collectionByName = new Map<string, string>()
  for (const v of allVars) {
    varByName.set(v.name, v.id)
    if (v.collectionId) collectionByName.set(v.collection, v.collectionId)
  }

  // ── Step 1: Create white primitive in Primitives / Gray ──
  console.log('=== Step 1: Create white primitive ===')

  const grayCollId = collectionByName.get('Primitives / Gray')
  if (!grayCollId) throw new Error('Cannot find Primitives / Gray collection')

  const whiteResult = await agent.send('CREATE_VARIABLE_COLLECTION', {
    existingCollectionId: grayCollId,
    variables: [{ name: 'white', type: 'COLOR', value: '#FFFFFF' }],
  })
  console.log(`  Created 'white': ${JSON.stringify(whiteResult.variables)}`)

  // ── Step 2: Create text/on-accent in Semantic / Dark ──
  console.log('\n=== Step 2: Create text/on-accent semantic token ===')

  const semanticCollId = collectionByName.get('Semantic / Dark')
  if (!semanticCollId) throw new Error('Cannot find Semantic / Dark collection')

  const onAccentResult = await agent.send('CREATE_VARIABLE_COLLECTION', {
    existingCollectionId: semanticCollId,
    variables: [{ name: 'text/on-accent', type: 'COLOR', value: '#FFFFFF' }],
  })
  console.log(`  Created 'text/on-accent': ${JSON.stringify(onAccentResult.variables)}`)

  // Refresh variable map
  const refreshedVars = await agent.send('FIND_VARIABLES', {})
  const freshVarByName = new Map<string, string>()
  for (const v of refreshedVars) freshVarByName.set(v.name, v.id)

  const onAccentId = freshVarByName.get('text/on-accent')!
  const textPrimaryId = freshVarByName.get('text/primary')!
  const textMutedId = freshVarByName.get('text/muted')!

  console.log(`  text/on-accent: ${onAccentId}`)
  console.log(`  text/primary: ${textPrimaryId}`)
  console.log(`  text/muted: ${textMutedId}`)

  // ── Step 3: Find all icon instances inside button variants and bind fills ──
  console.log('\n=== Step 3: Bind icon fills ===')

  const buttonSets = [
    { id: '16:177', name: 'Primary' },
    { id: '16:270', name: 'Secondary' },
    { id: '16:363', name: 'Ghost' },
  ]

  let bound = 0
  let failed = 0

  for (const set of buttonSets) {
    console.log(`\n  --- ${set.name} (${set.id}) ---`)
    const setNode = await agent.getNode(set.id, 1) as any
    if (!setNode.children) continue

    for (const variant of setNode.children) {
      const hasIcon = variant.name.includes('Icon=Left') ||
                      variant.name.includes('Icon=Right') ||
                      variant.name.includes('Icon=Both')
      if (!hasIcon) continue

      const detail = await agent.getNode(variant.id, 3) as any
      for (const child of (detail.children || [])) {
        if (child.type !== 'INSTANCE') continue

        for (const vec of (child.children || [])) {
          if (vec.type !== 'VECTOR') continue

          let targetColor = '#FFFFFF'
          let targetVarId = onAccentId

          if (set.name === 'Secondary') {
            targetColor = '#F9FAFB'
            targetVarId = textPrimaryId
          } else if (set.name === 'Ghost') {
            const isActive = variant.name.includes('Hover') || variant.name.includes('Active')
            if (isActive) {
              targetColor = '#F9FAFB'
              targetVarId = textPrimaryId
            } else {
              targetColor = '#9CA3AF'
              targetVarId = textMutedId
            }
          }

          try {
            await agent.send('SET_FILLS', { nodeId: vec.id, fills: [{ color: targetColor }] })
            await agent.send('BIND_VARIABLE', { nodeId: vec.id, field: 'fill', variableId: targetVarId })
            bound++
            console.log(`    ✓ ${variant.name} / ${child.name} → ${targetColor}`)
          } catch (e: any) {
            failed++
            console.log(`    ✗ ${vec.id}: ${e.message}`)
          }
        }
      }
    }
  }

  console.log(`\n  Icons: ${bound} bound, ${failed} failed`)

  // ── Step 4: Fix Primary button text fills (currently bound to text/inverse=#0B0F19) ──
  console.log('\n=== Step 4: Fix Primary button text → text/on-accent ===')

  const primarySet = await agent.getNode('16:177', 1) as any
  let textFixed = 0

  for (const variant of (primarySet.children || [])) {
    const detail = await agent.getNode(variant.id, 2) as any
    for (const child of (detail.children || [])) {
      if (child.type === 'TEXT') {
        try {
          await agent.send('SET_FILLS', { nodeId: child.id, fills: [{ color: '#FFFFFF' }] })
          await agent.send('BIND_VARIABLE', { nodeId: child.id, field: 'fill', variableId: onAccentId })
          textFixed++
        } catch {}
      }
    }
  }
  console.log(`  Fixed ${textFixed} text nodes`)

  // ── Step 5: Also add design token swatch to the canvas for white ──
  console.log('\n=== Step 5: Verify totals ===')
  const finalVars = await agent.send('FIND_VARIABLES', {})
  console.log(`  Total variables: ${finalVars.length}`)

  const newVars = finalVars.filter((v: any) => v.name === 'white' || v.name === 'text/on-accent')
  for (const v of newVars) {
    console.log(`  ${v.name} (${v.id}) in ${v.collection}`)
  }

  await agent.notify('White token + text/on-accent created. Icon fills bound!')
  console.log('\nDone!')
  agent.disconnect()
}

main().catch(console.error)
