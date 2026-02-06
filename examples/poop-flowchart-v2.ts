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

  // Delete old diagram
  const oldSections = await agent.findNodes({ name: 'The Sacred Protocol' })
  for (const s of oldSections) {
    await agent.deleteNode(s.id)
  }
  // Clean up orphaned connectors and stickies from old diagram
  const oldConnectors = await agent.findNodes({ type: 'CONNECTOR' })
  for (const c of oldConnectors) {
    await agent.deleteNode(c.id)
  }
  const oldStickies = await agent.findNodes({ type: 'STICKY' })
  for (const s of oldStickies) {
    await agent.deleteNode(s.id)
  }

  // Layout constants
  const COL_W = 300
  const ROW_H = 280
  const START_X = 100
  const START_Y = 100

  function pos(col: number, row: number): { x: number; y: number } {
    return { x: START_X + col * COL_W, y: START_Y + row * ROW_H }
  }

  const sectionId = await agent.createSection({
    name: 'The Sacred Protocol',
    x: 0,
    y: 0,
    width: COL_W * 7 + 200,
    height: ROW_H * 4 + 200,
  })

  // Row 0: main flow
  const p = {
    urge:     pos(0, 1),
    where:    pos(1, 1),
    enter:    pos(2, 1),
    stall:    pos(3, 1),
    phone:    pos(4, 1),
    scroll:   pos(5, 1),
    business: pos(6, 1),
    // Row 1: secondary
    rush:     pos(1, 2),
    wait:     pos(3, 2),
    reddit:   pos(5, 2),
    // Row 0 top: end flow
    tp:       pos(5, 0),
    wash:     pos(6, 0),
    // Panic below
    panic:    pos(4, 0),
    done:     pos(7, 0),
  }

  const urgeId = await agent.createShapeWithText({
    shapeType: 'ELLIPSE', text: 'Feel the urge',
    ...p.urge, color: '#FEE2E2',
  })

  const whereId = await agent.createShapeWithText({
    shapeType: 'DIAMOND', text: 'Near a\nbathroom?',
    ...p.where, color: '#FEF3C7',
  })

  const rushId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE', text: 'Initiate\npower walk',
    ...p.rush, color: '#FEE2E2',
  })

  const enterId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE', text: 'Enter\nbathroom',
    ...p.enter, color: '#DBEAFE',
  })

  const stallId = await agent.createShapeWithText({
    shapeType: 'DIAMOND', text: 'Stall\navailable?',
    ...p.stall, color: '#FEF3C7',
  })

  const waitId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE', text: 'Pretend to\nwash hands',
    ...p.wait, color: '#E0E7FF',
  })

  const phoneId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE', text: 'Pull out\nphone',
    ...p.phone, color: '#DBEAFE',
  })

  const scrollId = await agent.createShapeWithText({
    shapeType: 'DIAMOND', text: 'Doom scroll\nor focus?',
    ...p.scroll, color: '#FEF3C7',
  })

  const redditId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE', text: 'Open Reddit\n(lose 20 min)',
    ...p.reddit, color: '#FCE7F3',
  })

  const businessId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE', text: 'Handle\nbusiness',
    ...p.business, color: '#D1FAE5',
  })

  const tpId = await agent.createShapeWithText({
    shapeType: 'DIAMOND', text: 'Toilet paper\nstatus?',
    ...p.tp, color: '#FEF3C7',
  })

  const panicId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE', text: 'PANIC',
    ...p.panic, color: '#FEE2E2',
  })

  const washId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE', text: 'Wash hands\n(hopefully)',
    ...p.wash, color: '#DBEAFE',
  })

  const doneId = await agent.createShapeWithText({
    shapeType: 'ELLIPSE', text: 'Sweet relief',
    ...p.done, color: '#D1FAE5',
  })

  // Main flow connectors (left to right)
  await agent.batch([
    { command: 'CREATE_CONNECTOR', params: { startNodeId: urgeId, endNodeId: whereId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: whereId, endNodeId: enterId, text: 'Yes' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: enterId, endNodeId: stallId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: stallId, endNodeId: phoneId, text: 'Yes' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: phoneId, endNodeId: scrollId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: scrollId, endNodeId: businessId, text: 'Focus' } },
  ])

  // Branch down connectors
  await agent.batch([
    { command: 'CREATE_CONNECTOR', params: { startNodeId: whereId, endNodeId: rushId, text: 'No' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: stallId, endNodeId: waitId, text: 'No' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: scrollId, endNodeId: redditId, text: 'Doom scroll' } },
  ])

  // Feedback loops
  await agent.batch([
    { command: 'CREATE_CONNECTOR', params: { startNodeId: rushId, endNodeId: enterId, lineType: 'ELBOWED' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: waitId, endNodeId: stallId, lineType: 'ELBOWED' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: redditId, endNodeId: businessId, text: 'Eventually...', lineType: 'ELBOWED' } },
  ])

  // End flow (goes up then right)
  await agent.batch([
    { command: 'CREATE_CONNECTOR', params: { startNodeId: businessId, endNodeId: tpId, lineType: 'ELBOWED' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: tpId, endNodeId: washId, text: 'Sufficient' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: tpId, endNodeId: panicId, text: 'Empty roll' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: panicId, endNodeId: washId, text: 'Improvise', lineType: 'ELBOWED' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: washId, endNodeId: doneId } },
  ])

  // Sticky notes along the bottom
  const stickyY = START_Y + ROW_H * 3 + 40
  await agent.createSticky({
    text: 'Pro tip: Always check TP supply BEFORE sitting down',
    x: START_X, y: stickyY, color: '#FEF3C7',
  })
  await agent.createSticky({
    text: 'Legs going numb = time to wrap up the Reddit session',
    x: START_X + 350, y: stickyY, color: '#DBEAFE',
  })
  await agent.createSticky({
    text: 'The courtesy flush is not optional',
    x: START_X + 700, y: stickyY, color: '#D1FAE5',
  })

  await agent.zoomTo([sectionId])
  await agent.notify('The Sacred Protocol v2')

  console.log('Done')
  agent.disconnect()
}

main().catch(console.error)
