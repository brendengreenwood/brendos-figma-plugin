import { FigmaAgent } from '../server/agent-client.js'

interface ButtonState {
  state: string
  fillColor: string
  fillVar: string
  strokeColor?: string
  strokeVar?: string
  textColor: string
  textVar: string
  opacity: number
  focusRing?: boolean
  loadingSpinner?: boolean
}

const PRIMARY_STATES: ButtonState[] = [
  { state: 'Default',  fillColor: '#3B82F6', fillVar: 'accent/default', textColor: '#FFFFFF', textVar: 'text/inverse', opacity: 1 },
  { state: 'Hover',    fillColor: '#2563EB', fillVar: 'accent/hover',   textColor: '#FFFFFF', textVar: 'text/inverse', opacity: 1 },
  { state: 'Active',   fillColor: '#1D4ED8', fillVar: 'blue-700',       textColor: '#FFFFFF', textVar: 'text/inverse', opacity: 1 },
  { state: 'Focus',    fillColor: '#3B82F6', fillVar: 'accent/default', textColor: '#FFFFFF', textVar: 'text/inverse', opacity: 1, focusRing: true },
  { state: 'Disabled', fillColor: '#3B82F6', fillVar: 'accent/default', textColor: '#FFFFFF', textVar: 'text/inverse', opacity: 0.4 },
  { state: 'Loading',  fillColor: '#3B82F6', fillVar: 'accent/default', textColor: '#FFFFFF', textVar: 'text/inverse', opacity: 1, loadingSpinner: true },
]

const SECONDARY_STATES: ButtonState[] = [
  { state: 'Default',  fillColor: '#1F2937', fillVar: 'bg/tertiary',  strokeColor: '#374151', strokeVar: 'border/strong', textColor: '#F9FAFB', textVar: 'text/primary', opacity: 1 },
  { state: 'Hover',    fillColor: '#374151', fillVar: 'border/strong', strokeColor: '#374151', strokeVar: 'border/strong', textColor: '#F9FAFB', textVar: 'text/primary', opacity: 1 },
  { state: 'Active',   fillColor: '#111827', fillVar: 'bg/secondary',  strokeColor: '#374151', strokeVar: 'border/strong', textColor: '#F9FAFB', textVar: 'text/primary', opacity: 1 },
  { state: 'Focus',    fillColor: '#1F2937', fillVar: 'bg/tertiary',  strokeColor: '#3B82F6', strokeVar: 'accent/default', textColor: '#F9FAFB', textVar: 'text/primary', opacity: 1, focusRing: true },
  { state: 'Disabled', fillColor: '#1F2937', fillVar: 'bg/tertiary',  strokeColor: '#374151', strokeVar: 'border/strong', textColor: '#F9FAFB', textVar: 'text/primary', opacity: 0.4 },
  { state: 'Loading',  fillColor: '#1F2937', fillVar: 'bg/tertiary',  strokeColor: '#374151', strokeVar: 'border/strong', textColor: '#F9FAFB', textVar: 'text/primary', opacity: 1, loadingSpinner: true },
]

const GHOST_STATES: ButtonState[] = [
  { state: 'Default',  fillColor: '',        fillVar: '',             textColor: '#9CA3AF', textVar: 'text/muted', opacity: 1 },
  { state: 'Hover',    fillColor: '#1F2937', fillVar: 'bg/tertiary', textColor: '#F9FAFB', textVar: 'text/primary', opacity: 1 },
  { state: 'Active',   fillColor: '#111827', fillVar: 'bg/secondary', textColor: '#F9FAFB', textVar: 'text/primary', opacity: 1 },
  { state: 'Focus',    fillColor: '',        fillVar: '',             textColor: '#9CA3AF', textVar: 'text/muted', opacity: 1, focusRing: true },
  { state: 'Disabled', fillColor: '',        fillVar: '',             textColor: '#9CA3AF', textVar: 'text/muted', opacity: 0.4 },
  { state: 'Loading',  fillColor: '',        fillVar: '',             textColor: '#9CA3AF', textVar: 'text/muted', opacity: 1, loadingSpinner: true },
]

type IconConfig = 'None' | 'Left' | 'Right' | 'Both'
const ICON_CONFIGS: IconConfig[] = ['None', 'Left', 'Right', 'Both']

const FLOWER_COMPONENT = '15:15'
const CHEVRON_COMPONENT = '15:42'

const COL_WIDTH = 200
const COL_SPACING = 220
const BASE_X = 2120
const LABEL_X = 2000
const ROW_HEIGHT = 56
const TYPE_GAP = 20

const TEXT_STYLE_IDS: Record<string, string> = {
  'Heading / MD':  'S:5c125608dca7d891b8b830dc5eb2c275f22e5fad,',
  'Heading / SM':  'S:44c46cb99be9de2ac34b2cae64b62a3414085589,',
  'Code / SM':     'S:f9959cdbf05a5aa4ab898000db133a2a05471491,',
  'Code / Title':  'S:7e95e126b2b25ef8c3c301ca2731df9f96685eb5,',
  'Label / SM':    'S:ff250b0fe687e097d26604ced2f52bbfa31811c5,',
}

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 60_000 })
  await agent.connect()
  console.log('Connected — creating button icon variants\n')

  const allVars = await agent.send('FIND_VARIABLES', {})
  const varByName = new Map<string, string>()
  for (const v of allVars) varByName.set(v.name, v.id)

  async function bindVar(nodeId: string, field: string, varName: string): Promise<void> {
    const vid = varByName.get(varName)
    if (!vid) return
    try { await agent.send('BIND_VARIABLE', { nodeId, field, variableId: vid }) } catch {}
  }

  async function bindFill(nodeId: string, varName: string): Promise<void> {
    await bindVar(nodeId, 'fill', varName)
  }

  async function bindStroke(nodeId: string, varName: string): Promise<void> {
    await bindVar(nodeId, 'stroke', varName)
  }

  async function bindCorners(nodeId: string, varName: string): Promise<void> {
    for (const c of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) {
      await bindVar(nodeId, c, varName)
    }
  }

  // ── Step 1: Delete old button component sets and their row labels ──
  console.log('Deleting old button component sets...')
  const oldSetIds = ['5:573', '5:587', '5:601']
  for (const id of oldSetIds) {
    try { await agent.deleteNode(id); console.log(`  Deleted ${id}`) } catch (e: any) { console.log(`  Skip ${id}: ${e.message}`) }
  }

  const oldLabelIds = ['5:682', '5:689', '5:690', '5:691']
  for (const id of oldLabelIds) {
    try { await agent.deleteNode(id); console.log(`  Deleted label ${id}`) } catch (e: any) { console.log(`  Skip label ${id}: ${e.message}`) }
  }

  // Delete the stray button instance at y:876
  try { await agent.deleteNode('16:51'); console.log('  Deleted stray instance 16:51') } catch {}

  // ── Step 2: Shift content below y:304 down ──
  const OLD_BOTTOM = 304
  const NEW_BOTTOM = 780
  const DELTA = NEW_BOTTOM - OLD_BOTTOM

  console.log(`\nShifting content below y:${OLD_BOTTOM} down by ${DELTA}px...`)
  const page = await agent.getPage(1)
  const toShift = page
    .filter((n: any) => n.y > OLD_BOTTOM && n.id !== '5:681' && !oldSetIds.includes(n.id))
    .sort((a: any, b: any) => a.y - b.y)

  for (const n of toShift) {
    try {
      await agent.send('MOVE', { nodeId: n.id, x: n.x, y: n.y + DELTA })
      console.log(`  ${n.id} "${n.name}" y:${n.y} → y:${n.y + DELTA}`)
    } catch (e: any) {
      console.log(`  SKIP ${n.id}: ${e.message}`)
    }
  }

  // ── Step 3: Update section title and subtitle ──
  console.log('\nUpdating section labels...')
  try {
    await agent.send('SET_TEXT', { nodeId: '5:681', text: 'Buttons' })
  } catch {}

  const subtitleId = await agent.createText({
    text: '3 types × 4 icon configs × 6 states = 72 variants',
    x: 2200, y: 74,
    fontSize: 12,
    fontFamily: 'IBM Plex Mono', fontWeight: 'Regular',
    fills: [{ color: '#6B7280' }],
  })
  try { await agent.send('APPLY_TEXT_STYLE', { nodeId: subtitleId, styleId: TEXT_STYLE_IDS['Code / SM'] }) } catch {}

  // Update column headers Y (they're at y=96, keep them)
  // They stay in place — the grid starts at y=116

  // ── Step 4: Create row sub-labels for icon configs ──
  const iconLabels = ['None', '⬅ Left', 'Right ➡', '⬅ Both ➡']

  // ── Step 5: Create 72 button variants ──
  console.log('\nCreating 72 button variants...\n')

  const buttonConfigs: { label: string; setName: string; states: ButtonState[] }[] = [
    { label: 'Primary',   setName: 'Atoms / Button / Primary',   states: PRIMARY_STATES },
    { label: 'Secondary', setName: 'Atoms / Button / Secondary', states: SECONDARY_STATES },
    { label: 'Ghost',     setName: 'Atoms / Button / Ghost',     states: GHOST_STATES },
  ]

  let cursorY = 116

  for (const config of buttonConfigs) {
    console.log(`--- ${config.label} ---`)

    // Type row label
    const typeLabelId = await agent.createText({
      text: config.label,
      x: LABEL_X, y: cursorY + 12,
      fontSize: 14,
      fontFamily: 'IBM Plex Sans', fontWeight: 'Medium',
      fills: [{ color: '#F9FAFB' }],
    })
    try { await agent.send('APPLY_TEXT_STYLE', { nodeId: typeLabelId, styleId: TEXT_STYLE_IDS['Heading / MD'] }) } catch {}

    const variantIds: string[] = []

    for (let iconIdx = 0; iconIdx < ICON_CONFIGS.length; iconIdx++) {
      const iconCfg = ICON_CONFIGS[iconIdx]
      const rowY = cursorY + iconIdx * ROW_HEIGHT

      // Icon config sub-label
      if (iconIdx > 0) {
        const subLabelId = await agent.createText({
          text: iconLabels[iconIdx],
          x: LABEL_X + 70, y: rowY + 15,
          fontSize: 11,
          fontFamily: 'IBM Plex Mono', fontWeight: 'Regular',
          fills: [{ color: '#6B7280' }],
        })
        try { await agent.send('APPLY_TEXT_STYLE', { nodeId: subLabelId, styleId: TEXT_STYLE_IDS['Label / SM'] }) } catch {}
      }

      for (let stateIdx = 0; stateIdx < config.states.length; stateIdx++) {
        const state = config.states[stateIdx]
        const x = BASE_X + stateIdx * COL_SPACING
        const y = rowY

        const variantName = `State=${state.state}, Icon=${iconCfg}`
        const comp = await agent.createComponent({ name: variantName, x, y, width: COL_WIDTH, height: 44 })

        // Fill
        if (state.fillColor) {
          await agent.setFills(comp, [{ color: state.fillColor }])
          if (state.fillVar) await bindFill(comp, state.fillVar)
        } else {
          await agent.setFills(comp, [])
        }

        // Radius
        await agent.setCornerRadius(comp, 8)
        await bindCorners(comp, 'radius/md')

        // Stroke
        if (state.strokeColor) {
          await agent.setStrokes(comp, [{ color: state.strokeColor }], 1)
          if (state.strokeVar) await bindStroke(comp, state.strokeVar)
        }

        // Focus ring
        if (state.focusRing) {
          await agent.setStrokes(comp, [{ color: '#3B82F6' }], 2, 'OUTSIDE')
          await bindStroke(comp, 'accent/default')
        }

        // Opacity
        if (state.opacity < 1) {
          await agent.send('SET_OPACITY', { nodeId: comp, opacity: state.opacity })
        }

        // Auto-layout first so children position via auto-layout
        await agent.createAutoLayout(comp, 'HORIZONTAL', 8, { top: 12, right: 24, bottom: 12, left: 24 })
        await agent.send('SET_LAYOUT_ALIGN', {
          nodeId: comp,
          primaryAxisAlignItems: 'CENTER',
          counterAxisAlignItems: 'CENTER',
        })

        // Bind spacing
        await bindVar(comp, 'paddingTop', 'spacing/12')
        await bindVar(comp, 'paddingBottom', 'spacing/12')
        await bindVar(comp, 'paddingLeft', 'spacing/24')
        await bindVar(comp, 'paddingRight', 'spacing/24')
        await bindVar(comp, 'itemSpacing', 'spacing/8')

        // Children: icon left, text, icon right
        const needsLeftIcon = iconCfg === 'Left' || iconCfg === 'Both'
        const needsRightIcon = iconCfg === 'Right' || iconCfg === 'Both'

        if (needsLeftIcon && !state.loadingSpinner) {
          const iconId = await agent.send('CREATE_INSTANCE', {
            componentId: FLOWER_COMPONENT,
            x: 0, y: 0,
            parentId: comp,
          })
          await agent.send('RESIZE', { nodeId: iconId, width: 16, height: 16 })
          await bindVar(iconId, 'width', 'spacing/16')
          await bindVar(iconId, 'height', 'spacing/16')
        }

        // Text label
        const labelText = state.loadingSpinner ? '○  Loading...' : 'Button Label'
        const textId = await agent.createText({
          text: labelText,
          x: 0, y: 0,
          fontSize: 14,
          fontFamily: 'IBM Plex Sans', fontWeight: 'Medium',
          fills: [{ color: state.textColor }],
          parentId: comp,
        })
        if (state.textVar) {
          await agent.send('SET_FILLS', { nodeId: textId, fills: [{ color: state.textColor }] })
          await bindFill(textId, state.textVar)
        }
        await bindVar(textId, 'fontSize', 'fontSize/base')
        try { await agent.send('APPLY_TEXT_STYLE', { nodeId: textId, styleId: TEXT_STYLE_IDS['Heading / MD'] }) } catch {}

        if (needsRightIcon && !state.loadingSpinner) {
          const iconId = await agent.send('CREATE_INSTANCE', {
            componentId: CHEVRON_COMPONENT,
            x: 0, y: 0,
            parentId: comp,
          })
          await agent.send('RESIZE', { nodeId: iconId, width: 16, height: 16 })
          await bindVar(iconId, 'width', 'spacing/16')
          await bindVar(iconId, 'height', 'spacing/16')
        }

        // Loading state with icons: still show icon placeholders but dimmed
        if (state.loadingSpinner && (needsLeftIcon || needsRightIcon)) {
          // Skip — loading state shows text spinner only, no icons
        }

        variantIds.push(comp)
      }
    }

    // Combine all 24 variants into one component set
    try {
      const setId = await agent.send('COMBINE_AS_VARIANTS', {
        componentIds: variantIds,
        name: config.setName,
      })
      console.log(`  ✓ Created: ${config.setName} (${setId}) — ${variantIds.length} variants`)
    } catch (e: any) {
      console.log(`  ✗ COMBINE failed for ${config.label}: ${e.message}`)
    }

    cursorY += ICON_CONFIGS.length * ROW_HEIGHT + TYPE_GAP
  }

  // ── Step 6: Verify and zoom ──
  console.log('\nZooming to result...')
  const buttons = await agent.findNodes({ name: 'Atoms / Button*' })
  if (buttons.length > 0) {
    await agent.zoomTo(buttons.map((n: any) => n.id))
  }

  await agent.notify(`Button icon variants created! 3 types × 4 icon × 6 states = 72 variants`)
  console.log('Done!')
  agent.disconnect()
}

main().catch(console.error)
