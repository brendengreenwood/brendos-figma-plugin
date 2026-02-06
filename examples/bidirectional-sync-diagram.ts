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

  // Clear the page
  const allNodes = await agent.getPage(0)
  for (const n of allNodes) {
    try { await agent.deleteNode(n.id) } catch (_) {}
  }

  // Layout constants
  const COL = 400
  const ROW = 200
  const START_X = 100
  const START_Y = 100

  function pos(col: number, row: number): { x: number; y: number } {
    return { x: START_X + col * COL, y: START_Y + row * ROW }
  }

  // Create section
  const sectionId = await agent.createSection({
    name: 'Bidirectional Design ↔ Code Sync',
    x: 0,
    y: 0,
    width: COL * 6 + 200,
    height: ROW * 8 + 200,
  })

  // === LEFT SIDE: Code World ===
  const codeWorldId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: '💻 Code World',
    ...pos(0, 0),
    color: '#DBEAFE',
  })

  const reactAppId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'React App\n(Components + State)',
    ...pos(0, 1),
    color: '#BFDBFE',
  })

  const componentLibId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Component Library\n(Button, Card, Input...)',
    ...pos(0, 2),
    color: '#BFDBFE',
  })

  const codeTokensId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Design Tokens\n(CSS vars / Tailwind)',
    ...pos(0, 3),
    color: '#BFDBFE',
  })

  // === RIGHT SIDE: Figma World ===
  const figmaWorldId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: '🎨 Figma World',
    ...pos(4, 0),
    color: '#FCE7F3',
  })

  const figmaFileId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Figma Design File\n(Visual Layout)',
    ...pos(4, 1),
    color: '#FBCFE8',
  })

  const figmaComponentsId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Figma Components\n(Button, Card, Input...)',
    ...pos(4, 2),
    color: '#FBCFE8',
  })

  const figmaVariablesId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Figma Variables\n(Design Tokens)',
    ...pos(4, 3),
    color: '#FBCFE8',
  })

  // === CENTER: Agents ===
  const codeToFigmaId = await agent.createShapeWithText({
    shapeType: 'DIAMOND',
    text: 'Code → Figma\nAgent',
    ...pos(2, 1),
    color: '#D1FAE5',
  })

  const figmaToCodeId = await agent.createShapeWithText({
    shapeType: 'DIAMOND',
    text: 'Figma → Code\nDiff Agent',
    ...pos(2, 2),
    color: '#FEF3C7',
  })

  const tokenSyncId = await agent.createShapeWithText({
    shapeType: 'DIAMOND',
    text: 'Token Sync\nAgent',
    ...pos(2, 3),
    color: '#E0E7FF',
  })

  const mappingAgentId = await agent.createShapeWithText({
    shapeType: 'DIAMOND',
    text: 'Component\nMapping Agent',
    ...pos(2, 4.5),
    color: '#FEE2E2',
  })

  // === BOTTOM: The Loop ===
  const userEditsFigmaId = await agent.createShapeWithText({
    shapeType: 'ELLIPSE',
    text: 'Designer edits\nin Figma',
    ...pos(4, 5),
    color: '#FCE7F3',
  })

  const userEditsCodeId = await agent.createShapeWithText({
    shapeType: 'ELLIPSE',
    text: 'Dev builds\nin Code',
    ...pos(0, 5),
    color: '#DBEAFE',
  })

  const syncedStateId = await agent.createShapeWithText({
    shapeType: 'ELLIPSE',
    text: '✨ Both Stay\nIn Sync',
    ...pos(2, 6),
    color: '#D1FAE5',
  })

  // === Connectors ===
  await agent.batch([
    // Code world internal
    { command: 'CREATE_CONNECTOR', params: { startNodeId: codeWorldId, endNodeId: reactAppId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: reactAppId, endNodeId: componentLibId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: componentLibId, endNodeId: codeTokensId } },

    // Figma world internal
    { command: 'CREATE_CONNECTOR', params: { startNodeId: figmaWorldId, endNodeId: figmaFileId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: figmaFileId, endNodeId: figmaComponentsId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: figmaComponentsId, endNodeId: figmaVariablesId } },

    // Code → Figma flow
    { command: 'CREATE_CONNECTOR', params: { startNodeId: reactAppId, endNodeId: codeToFigmaId, lineType: 'ELBOWED', text: 'Parse JSX tree' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: codeToFigmaId, endNodeId: figmaFileId, lineType: 'ELBOWED', text: 'Generate nodes' } },

    // Figma → Code flow
    { command: 'CREATE_CONNECTOR', params: { startNodeId: figmaFileId, endNodeId: figmaToCodeId, lineType: 'ELBOWED', text: 'Snapshot diff' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: figmaToCodeId, endNodeId: reactAppId, lineType: 'ELBOWED', text: 'Patch code' } },

    // Token sync bidirectional
    { command: 'CREATE_CONNECTOR', params: { startNodeId: codeTokensId, endNodeId: tokenSyncId, lineType: 'ELBOWED' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: tokenSyncId, endNodeId: figmaVariablesId, lineType: 'ELBOWED' } },

    // Component mapping
    { command: 'CREATE_CONNECTOR', params: { startNodeId: componentLibId, endNodeId: mappingAgentId, lineType: 'ELBOWED' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: mappingAgentId, endNodeId: figmaComponentsId, lineType: 'ELBOWED' } },

    // User flows
    { command: 'CREATE_CONNECTOR', params: { startNodeId: userEditsCodeId, endNodeId: reactAppId, lineType: 'ELBOWED' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: userEditsFigmaId, endNodeId: figmaFileId, lineType: 'ELBOWED' } },

    // Both to synced
    { command: 'CREATE_CONNECTOR', params: { startNodeId: userEditsCodeId, endNodeId: syncedStateId, lineType: 'ELBOWED' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: userEditsFigmaId, endNodeId: syncedStateId, lineType: 'ELBOWED' } },
  ])

  // === Sticky Notes ===
  await agent.createSticky({
    text: 'Code → Figma Agent:\n• Parses React component tree\n• Maps components to Figma equivalents\n• Generates auto-layout frames\n• Preserves props as variant properties',
    x: START_X + COL * 1.2,
    y: START_Y + ROW * 0.5,
    color: '#D1FAE5',
  })

  await agent.createSticky({
    text: 'Figma → Code Diff Agent:\n• Compares snapshots (before/after)\n• Detects semantic changes\n• Generates minimal code patches\n• Understands intent, not just pixels',
    x: START_X + COL * 1.2,
    y: START_Y + ROW * 2,
    color: '#FEF3C7',
  })

  await agent.createSticky({
    text: 'Token Sync Agent:\n• Watches for variable changes\n• Exports Figma vars → CSS/Tailwind\n• Imports code tokens → Figma vars\n• Keeps both sources of truth aligned',
    x: START_X + COL * 1.2,
    y: START_Y + ROW * 3.5,
    color: '#E0E7FF',
  })

  await agent.createSticky({
    text: 'Component Mapping Agent:\n• Maintains React ↔ Figma mappings\n• Uses Code Connect as starting point\n• Maps props to variant properties\n• Handles slot/children relationships',
    x: START_X + COL * 3,
    y: START_Y + ROW * 4.5,
    color: '#FEE2E2',
  })

  await agent.createSticky({
    text: 'The key insight:\nLLMs can reason about INTENT.\n\n"Did they mean to change the padding, or just nudge it temporarily?"\n\nA trained agent can make these judgment calls.',
    x: START_X + COL * 1.5,
    y: START_Y + ROW * 6,
    color: '#FEF3C7',
    isWideWidth: true,
  })

  await agent.zoomTo([sectionId])
  await agent.notify('Bidirectional sync diagram created!')

  console.log('Done')
  agent.disconnect()
}

main().catch(console.error)
