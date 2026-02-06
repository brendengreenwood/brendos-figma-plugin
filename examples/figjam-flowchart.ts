import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent()
  await agent.connect()
  console.log('Connected')

  const { editorType } = await agent.getEditorType()
  if (editorType !== 'figjam') {
    console.error('This script requires a FigJam file. Current editor:', editorType)
    agent.disconnect()
    return
  }

  const sectionId = await agent.createSection({
    name: 'User Authentication Flow',
    x: 0,
    y: 0,
    width: 1400,
    height: 800,
  })

  const startId = await agent.createShapeWithText({
    shapeType: 'ELLIPSE',
    text: 'Start',
    x: 100,
    y: 300,
    color: '#DBEAFE',
  })

  const loginId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Show Login Form',
    x: 350,
    y: 280,
    color: '#E0E7FF',
  })

  const checkId = await agent.createShapeWithText({
    shapeType: 'DIAMOND',
    text: 'Valid\nCredentials?',
    x: 650,
    y: 260,
    color: '#FEF3C7',
  })

  const successId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Dashboard',
    x: 950,
    y: 200,
    color: '#D1FAE5',
  })

  const failId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Show Error',
    x: 950,
    y: 400,
    color: '#FEE2E2',
  })

  await agent.batch([
    {
      command: 'CREATE_CONNECTOR',
      params: { startNodeId: startId, endNodeId: loginId, lineType: 'ELBOWED' },
    },
    {
      command: 'CREATE_CONNECTOR',
      params: { startNodeId: loginId, endNodeId: checkId, lineType: 'ELBOWED' },
    },
    {
      command: 'CREATE_CONNECTOR',
      params: {
        startNodeId: checkId,
        endNodeId: successId,
        lineType: 'ELBOWED',
        text: 'Yes',
        endStrokeCap: 'ARROW_EQUILATERAL',
      },
    },
    {
      command: 'CREATE_CONNECTOR',
      params: {
        startNodeId: checkId,
        endNodeId: failId,
        lineType: 'ELBOWED',
        text: 'No',
        endStrokeCap: 'ARROW_EQUILATERAL',
      },
    },
    {
      command: 'CREATE_CONNECTOR',
      params: {
        startNodeId: failId,
        endNodeId: loginId,
        lineType: 'CURVED',
        text: 'Retry',
        endStrokeCap: 'ARROW_EQUILATERAL',
      },
    },
  ])

  await agent.createSticky({
    text: 'TODO: Add OAuth2 support for social login providers',
    x: 100,
    y: 550,
    color: '#FEF3C7',
  })

  await agent.createCodeBlock({
    code: [
      'async function authenticate(email: string, password: string): Promise<Session> {',
      '  const user = await db.users.findByEmail(email)',
      '  if (!user || !await bcrypt.compare(password, user.passwordHash)) {',
      '    throw new AuthError("Invalid credentials")',
      '  }',
      '  return createSession(user)',
      '}',
    ].join('\n'),
    language: 'TYPESCRIPT',
    x: 500,
    y: 550,
  })

  await agent.createTable({
    rows: 4,
    columns: 3,
    x: 100,
    y: 100,
    name: 'Auth Endpoints',
    cellData: [
      { row: 0, col: 0, text: 'Method' },
      { row: 0, col: 1, text: 'Endpoint' },
      { row: 0, col: 2, text: 'Description' },
      { row: 1, col: 0, text: 'POST' },
      { row: 1, col: 1, text: '/api/auth/login' },
      { row: 1, col: 2, text: 'Email/password login' },
      { row: 2, col: 0, text: 'POST' },
      { row: 2, col: 1, text: '/api/auth/register' },
      { row: 2, col: 2, text: 'New user registration' },
      { row: 3, col: 0, text: 'DELETE' },
      { row: 3, col: 1, text: '/api/auth/session' },
      { row: 3, col: 2, text: 'Logout' },
    ],
  })

  await agent.zoomTo([sectionId])
  await agent.notify('FigJam flowchart created!')

  console.log('Flowchart created successfully')
  agent.disconnect()
}

main().catch(console.error)
