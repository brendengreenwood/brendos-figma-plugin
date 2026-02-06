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

  // Layout
  const COL = 350
  const ROW = 220
  const START_X = 100
  const START_Y = 100

  function pos(col: number, row: number): { x: number; y: number } {
    return { x: START_X + col * COL, y: START_Y + row * ROW }
  }

  const sectionId = await agent.createSection({
    name: 'Designer Workflow: Vibe Code → Figma → Code',
    x: 0,
    y: 0,
    width: COL * 8 + 200,
    height: ROW * 6 + 300,
  })

  // === PHASE 1: Vibe Coding ===
  const phase1Label = await agent.createSticky({
    text: '1️⃣ VIBE CODING',
    ...pos(0, 0),
    color: '#DBEAFE',
  })

  const startId = await agent.createShapeWithText({
    shapeType: 'ELLIPSE',
    text: 'Designer has\nan idea',
    ...pos(0, 1),
    color: '#DBEAFE',
  })

  const promptClaudeId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Prompt Claude:\n"Build me a dashboard\nwith these features..."',
    ...pos(1, 1),
    color: '#BFDBFE',
  })

  const claudeBuildsId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Claude builds\nReact prototype\n(components + logic)',
    ...pos(2, 1),
    color: '#BFDBFE',
  })

  const previewId = await agent.createShapeWithText({
    shapeType: 'DIAMOND',
    text: 'Preview in\nbrowser',
    ...pos(3, 1),
    color: '#FEF3C7',
  })

  const iterateCodeId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Iterate with\nprompts',
    ...pos(3, 2),
    color: '#BFDBFE',
  })

  // === PHASE 2: Push to Figma ===
  const phase2Label = await agent.createSticky({
    text: '2️⃣ PUSH TO FIGMA',
    ...pos(4, 0),
    color: '#D1FAE5',
  })

  const happyWithCodeId = await agent.createShapeWithText({
    shapeType: 'DIAMOND',
    text: 'Happy with\nprototype?',
    ...pos(4, 1),
    color: '#FEF3C7',
  })

  const runAgentId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Run:\n"Push to Figma"',
    ...pos(5, 1),
    color: '#D1FAE5',
  })

  const agentParsesId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Agent parses\nReact tree,\nmaps components',
    ...pos(5, 2),
    color: '#A7F3D0',
  })

  const figmaGeneratedId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Figma file\ngenerated with\nlive components',
    ...pos(6, 2),
    color: '#A7F3D0',
  })

  // === PHASE 3: Design in Figma ===
  const phase3Label = await agent.createSticky({
    text: '3️⃣ DESIGN IN FIGMA',
    ...pos(6, 0),
    color: '#FCE7F3',
  })

  const openFigmaId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Open Figma,\nsee your prototype\nas editable design',
    ...pos(6, 1),
    color: '#FBCFE8',
  })

  const tweakDesignId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Tweak spacing,\ncolors, typography,\nlayout...',
    ...pos(7, 1),
    color: '#FBCFE8',
  })

  const addScreensId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Add new screens,\nvariants, states',
    ...pos(7, 2),
    color: '#FBCFE8',
  })

  // === PHASE 4: Sync Back ===
  const phase4Label = await agent.createSticky({
    text: '4️⃣ SYNC BACK TO CODE',
    ...pos(4, 3),
    color: '#FEF3C7',
  })

  const happyWithDesignId = await agent.createShapeWithText({
    shapeType: 'DIAMOND',
    text: 'Happy with\ndesign?',
    ...pos(5, 3),
    color: '#FEF3C7',
  })

  const runSyncId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Run:\n"Sync to Code"',
    ...pos(6, 3),
    color: '#FDE68A',
  })

  const agentDiffsId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Agent diffs\nFigma changes,\ngenerates patches',
    ...pos(6, 4),
    color: '#FDE68A',
  })

  const codeUpdatedId = await agent.createShapeWithText({
    shapeType: 'ROUNDED_RECTANGLE',
    text: 'Code updated\nwith design\nchanges',
    ...pos(5, 4),
    color: '#FDE68A',
  })

  // === PHASE 5: The Loop ===
  const loopBackId = await agent.createShapeWithText({
    shapeType: 'ELLIPSE',
    text: 'Continue\niterating...',
    ...pos(3, 4),
    color: '#E0E7FF',
  })

  // === Connectors ===
  await agent.batch([
    // Phase 1 flow
    { command: 'CREATE_CONNECTOR', params: { startNodeId: startId, endNodeId: promptClaudeId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: promptClaudeId, endNodeId: claudeBuildsId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: claudeBuildsId, endNodeId: previewId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: previewId, endNodeId: iterateCodeId, text: 'Not yet' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: iterateCodeId, endNodeId: promptClaudeId, lineType: 'ELBOWED' } },

    // Phase 1 → 2
    { command: 'CREATE_CONNECTOR', params: { startNodeId: previewId, endNodeId: happyWithCodeId, text: 'Looks good!' } },

    // Phase 2 flow
    { command: 'CREATE_CONNECTOR', params: { startNodeId: happyWithCodeId, endNodeId: runAgentId, text: 'Yes' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: happyWithCodeId, endNodeId: iterateCodeId, text: 'No', lineType: 'ELBOWED' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: runAgentId, endNodeId: agentParsesId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: agentParsesId, endNodeId: figmaGeneratedId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: figmaGeneratedId, endNodeId: openFigmaId } },

    // Phase 3 flow
    { command: 'CREATE_CONNECTOR', params: { startNodeId: openFigmaId, endNodeId: tweakDesignId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: tweakDesignId, endNodeId: addScreensId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: addScreensId, endNodeId: happyWithDesignId, lineType: 'ELBOWED' } },

    // Phase 4 flow
    { command: 'CREATE_CONNECTOR', params: { startNodeId: happyWithDesignId, endNodeId: tweakDesignId, text: 'More tweaks', lineType: 'ELBOWED' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: happyWithDesignId, endNodeId: runSyncId, text: 'Yes' } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: runSyncId, endNodeId: agentDiffsId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: agentDiffsId, endNodeId: codeUpdatedId } },
    { command: 'CREATE_CONNECTOR', params: { startNodeId: codeUpdatedId, endNodeId: loopBackId } },

    // Loop back
    { command: 'CREATE_CONNECTOR', params: { startNodeId: loopBackId, endNodeId: previewId, lineType: 'ELBOWED', text: 'Back to coding' } },
  ])

  // === Explanatory Stickies ===
  await agent.createSticky({
    text: 'THE MAGIC:\nYour React code becomes\neditable Figma designs.\nYour Figma edits become\ncode changes.\n\nNo export/import.\nNo copy-paste.\nJust flow.',
    x: START_X + COL * 0.5,
    y: START_Y + ROW * 3.5,
    color: '#D1FAE5',
    isWideWidth: true,
  })

  await agent.createSticky({
    text: 'REQUIREMENTS:\n• Shared component library\n  (React + Figma, mapped)\n• Design tokens in sync\n• AI agents that understand\n  both representations',
    x: START_X + COL * 0.5,
    y: START_Y + ROW * 5,
    color: '#E0E7FF',
    isWideWidth: true,
  })

  await agent.createSticky({
    text: 'WHAT THE AGENT DOES:\n"Push to Figma"\n→ Reads your JSX\n→ Finds <Button variant="primary">\n→ Creates Figma Button instance\n   with variant=Primary\n→ Preserves layout relationships',
    x: START_X + COL * 4,
    y: START_Y + ROW * 5,
    color: '#D1FAE5',
    isWideWidth: true,
  })

  await agent.createSticky({
    text: 'WHAT THE AGENT DOES:\n"Sync to Code"\n→ Diffs before/after snapshots\n→ "Card padding: 16px → 24px"\n→ "New variant: Button/Destructive"\n→ Generates code patches\n→ You review & merge',
    x: START_X + COL * 6,
    y: START_Y + ROW * 5,
    color: '#FEF3C7',
    isWideWidth: true,
  })

  await agent.zoomTo([sectionId])
  await agent.notify('Designer workflow diagram created!')

  console.log('Done')
  agent.disconnect()
}

main().catch(console.error)
