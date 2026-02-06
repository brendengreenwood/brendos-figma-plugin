import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent()
  await agent.connect()
  console.log('Connected')

  const { editorType } = await agent.getEditorType()
  if (editorType !== 'figjam') {
    console.error('Requires FigJam. Current:', editorType)
    agent.disconnect()
    return
  }

  // Nuke everything on the page (top-level only, ignore errors from already-deleted children)
  const allNodes = await agent.getPage(0)
  for (const n of allNodes) {
    try { await agent.deleteNode(n.id) } catch (_) {}
  }

  // ── Layout rules ──
  // All ShapeWithText nodes are 176x176
  // Stickies are 240x240
  // Center-to-center spacing: 280px horizontal, 300px vertical
  // This gives 104px gap between 176px shapes (plenty for connectors)
  const SHAPE = 176
  const GAP_H = 280
  const GAP_V = 300
  const PAD = 120

  // Position = center of shape. We'll subtract SHAPE/2 when placing.
  function place(col: number, row: number): { x: number; y: number } {
    return {
      x: PAD + col * GAP_H,
      y: PAD + row * GAP_V,
    }
  }

  // ── Create shapes ──
  // Row 1 (middle): main happy path left-to-right
  // Row 0 (top): end sequence after business
  // Row 2 (bottom): "No" branches

  const ids: Record<string, string> = {}

  const shapes: Array<{
    key: string
    shapeType: string
    text: string
    col: number
    row: number
    color: string
  }> = [
    // Row 1: main flow
    { key: 'urge',     shapeType: 'ELLIPSE',            text: 'Feel the urge',       col: 0, row: 1, color: '#FEE2E2' },
    { key: 'where',    shapeType: 'DIAMOND',             text: 'Near a\nbathroom?',   col: 1, row: 1, color: '#FEF3C7' },
    { key: 'enter',    shapeType: 'ROUNDED_RECTANGLE',   text: 'Enter\nbathroom',     col: 2, row: 1, color: '#DBEAFE' },
    { key: 'stall',    shapeType: 'DIAMOND',             text: 'Stall\navailable?',   col: 3, row: 1, color: '#FEF3C7' },
    { key: 'phone',    shapeType: 'ROUNDED_RECTANGLE',   text: 'Pull out\nphone',     col: 4, row: 1, color: '#DBEAFE' },
    { key: 'scroll',   shapeType: 'DIAMOND',             text: 'Doom scroll\nor focus?', col: 5, row: 1, color: '#FEF3C7' },
    { key: 'business', shapeType: 'ROUNDED_RECTANGLE',   text: 'Handle\nbusiness',    col: 6, row: 1, color: '#D1FAE5' },

    // Row 2: "No" branches
    { key: 'rush',     shapeType: 'ROUNDED_RECTANGLE',   text: 'Initiate\npower walk', col: 1, row: 2, color: '#FEE2E2' },
    { key: 'wait',     shapeType: 'ROUNDED_RECTANGLE',   text: 'Pretend to\nwash hands', col: 3, row: 2, color: '#E0E7FF' },
    { key: 'reddit',   shapeType: 'ROUNDED_RECTANGLE',   text: 'Open Reddit\n(lose 20 min)', col: 5, row: 2, color: '#FCE7F3' },

    // Row 0: end flow
    { key: 'tp',       shapeType: 'DIAMOND',             text: 'Toilet paper\nstatus?', col: 6, row: 0, color: '#FEF3C7' },
    { key: 'panic',    shapeType: 'ROUNDED_RECTANGLE',   text: 'PANIC',                col: 5, row: 0, color: '#FEE2E2' },
    { key: 'wash',     shapeType: 'ROUNDED_RECTANGLE',   text: 'Wash hands\n(hopefully)', col: 7, row: 0, color: '#DBEAFE' },
    { key: 'done',     shapeType: 'ELLIPSE',             text: 'Sweet relief',         col: 8, row: 0, color: '#D1FAE5' },
  ]

  for (const s of shapes) {
    const p = place(s.col, s.row)
    ids[s.key] = await agent.createShapeWithText({
      shapeType: s.shapeType,
      text: s.text,
      x: p.x,
      y: p.y,
      color: s.color,
    })
  }

  // ── Connectors ──
  // Main flow (left to right, row 1)
  const connectors: Array<{
    from: string
    to: string
    text?: string
    lineType?: string
  }> = [
    { from: 'urge',   to: 'where' },
    { from: 'where',  to: 'enter',    text: 'Yes' },
    { from: 'enter',  to: 'stall' },
    { from: 'stall',  to: 'phone',    text: 'Yes' },
    { from: 'phone',  to: 'scroll' },
    { from: 'scroll', to: 'business', text: 'Focus' },

    // Branches down
    { from: 'where',  to: 'rush',     text: 'No' },
    { from: 'stall',  to: 'wait',     text: 'No' },
    { from: 'scroll', to: 'reddit',   text: 'Doom scroll' },

    // Feedback loops back up
    { from: 'rush',   to: 'enter',    lineType: 'ELBOWED' },
    { from: 'wait',   to: 'stall',    lineType: 'ELBOWED' },
    { from: 'reddit', to: 'business', text: 'Eventually...', lineType: 'ELBOWED' },

    // End flow
    { from: 'business', to: 'tp',     lineType: 'ELBOWED' },
    { from: 'tp',       to: 'wash',   text: 'Sufficient' },
    { from: 'tp',       to: 'panic',  text: 'Empty roll' },
    { from: 'panic',    to: 'wash',   text: 'Improvise', lineType: 'ELBOWED' },
    { from: 'wash',     to: 'done' },
  ]

  // Batch all connectors
  await agent.batch(
    connectors.map(c => ({
      command: 'CREATE_CONNECTOR',
      params: {
        startNodeId: ids[c.from],
        endNodeId: ids[c.to],
        text: c.text,
        lineType: c.lineType,
      },
    }))
  )

  // ── Stickies ──
  const stickyY = PAD + 2 * GAP_V + SHAPE + 80
  await agent.createSticky({
    text: 'Pro tip: Always check TP supply BEFORE sitting down',
    x: PAD, y: stickyY, color: '#FEF3C7',
  })
  await agent.createSticky({
    text: 'Legs going numb = time to wrap up the Reddit session',
    x: PAD + 380, y: stickyY, color: '#DBEAFE',
  })
  await agent.createSticky({
    text: 'The courtesy flush is not optional',
    x: PAD + 760, y: stickyY, color: '#D1FAE5',
  })

  // ── Section container ──
  // Calculate bounds from all content
  const maxCol = 8
  const maxRow = 2
  const sectionW = PAD + maxCol * GAP_H + SHAPE + PAD
  const sectionH = stickyY + 240 + PAD  // stickies are 240px tall

  const sectionId = await agent.createSection({
    name: 'The Sacred Protocol',
    x: -60,
    y: -60,
    width: sectionW + 60,
    height: sectionH + 60,
  })

  await agent.zoomTo([sectionId])
  await agent.notify('The Sacred Protocol v3')

  console.log('Done')
  agent.disconnect()
}

main().catch(console.error)
