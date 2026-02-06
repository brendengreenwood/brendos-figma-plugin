import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent()
  await agent.connect()

  const nodes = await agent.findNodes({ type: 'SHAPE_WITH_TEXT' })
  for (const n of nodes) {
    console.log(`${n.type} "${n.characters}" shapeType=${n.shapeType} w=${n.width} h=${n.height}`)
  }

  const ellipses = await agent.findNodes({ type: 'ELLIPSE' })
  for (const n of ellipses) {
    console.log(`${n.type} "${n.name}" w=${n.width} h=${n.height}`)
  }

  const stickies = await agent.findNodes({ type: 'STICKY' })
  for (const n of stickies) {
    console.log(`${n.type} "${n.characters}" w=${n.width} h=${n.height}`)
  }

  const sections = await agent.findNodes({ type: 'SECTION' })
  for (const n of sections) {
    console.log(`${n.type} "${n.name}" w=${n.width} h=${n.height}`)
  }

  agent.disconnect()
}

main().catch(console.error)
