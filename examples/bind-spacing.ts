import { FigmaAgent } from '../server/agent-client.js'

const SNAP_MAP: Record<number, string> = {
  6: 'spacing/8',
  8: 'spacing/8',
  10: 'spacing/12',
  12: 'spacing/12',
  13: 'spacing/12',
  14: 'spacing/12',
  16: 'spacing/16',
  20: 'spacing/20',
  24: 'spacing/24',
  32: 'spacing/32',
  40: 'spacing/40',
  48: 'spacing/48',
  64: 'spacing/64',
}

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — binding spacing variables to all component padding/gap\n')

  const allVars = await agent.send('FIND_VARIABLES', {})
  const varMap = new Map<string, string>()
  for (const v of allVars) varMap.set(v.name, v.id)

  async function bindField(nodeId: string, field: string, varName: string): Promise<boolean> {
    const vid = varMap.get(varName)
    if (!vid) {
      console.log(`    WARN: variable ${varName} not found`)
      return false
    }
    try {
      await agent.send('BIND_VARIABLE', { nodeId, field, variableId: vid })
      return true
    } catch (e: any) {
      console.log(`    ERR binding ${field} → ${varName}: ${e.message}`)
      return false
    }
  }

  const sets = await agent.findNodes({ type: 'COMPONENT_SET' })

  for (const set of sets) {
    console.log(`\n${set.name}`)
    const setNode = await agent.getNode(set.id, 2)

    for (const variant of setNode.children || []) {
      const detail = await agent.getNode(variant.id, 1) as any
      if (!detail.layoutMode) continue

      const pT = detail.paddingTop as number
      const pR = detail.paddingRight as number
      const pB = detail.paddingBottom as number
      const pL = detail.paddingLeft as number
      const gap = detail.itemSpacing as number

      const snapT = SNAP_MAP[pT]
      const snapR = SNAP_MAP[pR]
      const snapB = SNAP_MAP[pB]
      const snapL = SNAP_MAP[pL]
      const snapGap = SNAP_MAP[gap]

      console.log(`  ${detail.name} (${detail.id})`)
      console.log(`    current: T=${pT} R=${pR} B=${pB} L=${pL} gap=${gap}`)

      let changes = ''

      if (snapT) {
        await bindField(detail.id, 'paddingTop', snapT)
        changes += `T→${snapT} `
      }
      if (snapR) {
        await bindField(detail.id, 'paddingRight', snapR)
        changes += `R→${snapR} `
      }
      if (snapB) {
        await bindField(detail.id, 'paddingBottom', snapB)
        changes += `B→${snapB} `
      }
      if (snapL) {
        await bindField(detail.id, 'paddingLeft', snapL)
        changes += `L→${snapL} `
      }
      if (snapGap) {
        await bindField(detail.id, 'itemSpacing', snapGap)
        changes += `gap→${snapGap}`
      }

      if (changes) {
        console.log(`    bound: ${changes}`)
      } else {
        console.log(`    nothing to bind (all zero)`)
      }

      // Also check children with auto-layout (nested frames)
      for (const child of detail.children || []) {
        const childDetail = await agent.getNode(child.id, 1) as any
        if (!childDetail.layoutMode) continue

        const cT = childDetail.paddingTop as number
        const cR = childDetail.paddingRight as number
        const cB = childDetail.paddingBottom as number
        const cL = childDetail.paddingLeft as number
        const cGap = childDetail.itemSpacing as number

        if (cT === 0 && cR === 0 && cB === 0 && cL === 0 && cGap === 0) continue

        console.log(`    └─ ${childDetail.name} (${childDetail.id})`)
        console.log(`       current: T=${cT} R=${cR} B=${cB} L=${cL} gap=${cGap}`)

        let childChanges = ''
        if (SNAP_MAP[cT]) { await bindField(childDetail.id, 'paddingTop', SNAP_MAP[cT]); childChanges += `T→${SNAP_MAP[cT]} ` }
        if (SNAP_MAP[cR]) { await bindField(childDetail.id, 'paddingRight', SNAP_MAP[cR]); childChanges += `R→${SNAP_MAP[cR]} ` }
        if (SNAP_MAP[cB]) { await bindField(childDetail.id, 'paddingBottom', SNAP_MAP[cB]); childChanges += `B→${SNAP_MAP[cB]} ` }
        if (SNAP_MAP[cL]) { await bindField(childDetail.id, 'paddingLeft', SNAP_MAP[cL]); childChanges += `L→${SNAP_MAP[cL]} ` }
        if (SNAP_MAP[cGap]) { await bindField(childDetail.id, 'itemSpacing', SNAP_MAP[cGap]); childChanges += `gap→${SNAP_MAP[cGap]}` }
        console.log(`       bound: ${childChanges || 'nothing'}`)
      }
    }
  }

  await agent.notify('All spacing variables bound!')
  console.log('\nDone!')
  agent.disconnect()
}

main().catch(console.error)
