import { FigmaAgent } from '../server/agent-client.js'
import { writeFileSync } from 'fs'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ autoSnapshot: true })
  const snapshot = await agent.connect()

  console.log('=== File Info ===')
  console.log('File:', snapshot?.fileName)
  console.log('Editor:', snapshot?.editorType)
  console.log('Page:', snapshot?.pageStructure?.length, 'top-level nodes')
  console.log('Components:', snapshot?.components?.sets?.length, 'sets,', snapshot?.components?.standalone?.length, 'standalone')
  console.log('Variables:', snapshot?.variables?.length, 'collections')

  console.log('\n=== Screenshot Test ===')
  const screenshot = await agent.exportViewport('PNG', 0.5)
  console.log('Viewport:', screenshot.width, 'x', screenshot.height)
  console.log('Base64 length:', screenshot.base64.length, 'chars')

  // Save screenshot to file for verification
  const buffer = Buffer.from(screenshot.base64, 'base64')
  writeFileSync('snapshots/viewport-test.png', buffer)
  console.log('Saved to: snapshots/viewport-test.png')

  agent.disconnect()
}

main().catch(console.error)
