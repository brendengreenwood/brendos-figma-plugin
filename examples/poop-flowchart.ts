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

  const sectionId = await agent.createSection({
    name: 'The Sacred Protocol',
    x: 0,
    y: 0,
    width: 2200,
    height: 1000,
  })

  const urgeId = await agent.createShapeWithText({
    shapeType: 'ELLIPSE',
    text: 'Feel the urge',
    x: 100,
    y: 350,
    color: '#FEE2E2',
  })

  const whereId = await agent.createShapeWithText({
    shapeType: 'DIAMOND',
    text: 'Near a\nbathroom?',
    x: 350,
    y: 320,
    color: '#FEF3C7',
  })

  const rushId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Initiate power walk',
    x: 350,
    y: 550,
    color: '#FEE2E2',
  })

  const enterId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Enter bathroom',
    x: 620,
    y: 330,
    color: '#DBEAFE',
  })

  const stallId = await agent.createShapeWithText({
    shapeType: 'DIAMOND',
    text: 'Stall\navailable?',
    x: 880,
    y: 320,
    color: '#FEF3C7',
  })

  const waitId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Pretend to wash hands\nwhile waiting',
    x: 880,
    y: 550,
    color: '#E0E7FF',
  })

  const phoneId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Pull out phone',
    x: 1140,
    y: 330,
    color: '#DBEAFE',
  })

  const scrollId = await agent.createShapeWithText({
    shapeType: 'DIAMOND',
    text: 'Doom scroll\nor focus?',
    x: 1400,
    y: 320,
    color: '#FEF3C7',
  })

  const redditId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Open Reddit\n(lose 20 min)',
    x: 1400,
    y: 550,
    color: '#FCE7F3',
  })

  const businessId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Handle business',
    x: 1650,
    y: 330,
    color: '#D1FAE5',
  })

  const tpId = await agent.createShapeWithText({
    shapeType: 'DIAMOND',
    text: 'Toilet paper\nstatus?',
    x: 1900,
    y: 320,
    color: '#FEF3C7',
  })

  const panicId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'PANIC',
    x: 1900,
    y: 550,
    color: '#FEE2E2',
  })

  const washId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Wash hands\n(hopefully)',
    x: 2050,
    y: 170,
    color: '#DBEAFE',
  })

  const doneId = await agent.createShapeWithText({
    shapeType: 'ELLIPSE',
    text: 'Sweet relief',
    x: 2050,
    y: 10,
    color: '#D1FAE5',
  })

  await agent.batch([
    { command: 'CREATE_CONNECTOR', params: { startNodeId: urgeId, endNodeId: whereId, endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: whereId, endNodeId: enterId, text: 'Yes', endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: whereId, endNodeId: rushId, text: 'No', endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: rushId, endNodeId: enterId, lineType: 'CURVED', endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: enterId, endNodeId: stallId, endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: stallId, endNodeId: phoneId, text: 'Yes', endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: stallId, endNodeId: waitId, text: 'No', endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: waitId, endNodeId: stallId, lineType: 'CURVED', endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: phoneId, endNodeId: scrollId, endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: scrollId, endNodeId: businessId, text: 'Focus', endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: scrollId, endNodeId: redditId, text: 'Doom scroll', endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: redditId, endNodeId: businessId, lineType: 'CURVED', text: 'Eventually...', endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: businessId, endNodeId: tpId, endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: tpId, endNodeId: washId, text: 'Sufficient', endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: tpId, endNodeId: panicId, text: 'Empty roll', endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: panicId, endNodeId: washId, lineType: 'CURVED', text: 'Improvise', endStrokeCap: 'ARROW_EQUILATERAL' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: washId, endNodeId: doneId, endStrokeCap: 'ARROW_EQUILATERAL' } },
  ])

  await agent.createSticky({
    text: 'Pro tip: Always check TP supply BEFORE sitting down',
    x: 100,
    y: 700,
    color: '#FEF3C7',
  })

  await agent.createSticky({
    text: 'Legs going numb = time to wrap up the Reddit session',
    x: 450,
    y: 700,
    color: '#DBEAFE',
  })

  await agent.createSticky({
    text: 'The courtesy flush is not optional',
    x: 800,
    y: 700,
    color: '#D1FAE5',
  })

  await agent.zoomTo([sectionId])
  await agent.notify('The Sacred Protocol has been documented.')

  console.log('Done')
  agent.disconnect()
}

main().catch(console.error)
