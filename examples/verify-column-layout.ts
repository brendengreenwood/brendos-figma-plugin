import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Verifying column-specific layout...\n')

  const page = await agent.getPage(1)

  const columns: Record<string, { minX: number; maxX: number }> = {
    'Left tokens (x:0-1800)': { minX: 0, maxX: 1900 },
    'Atoms (x:2000-3500)': { minX: 2000, maxX: 3500 },
    'Molecules (x:4200-5600)': { minX: 4200, maxX: 5600 },
    'Organisms (x:5800-8000)': { minX: 5800, maxX: 8000 },
  }

  for (const [colName, { minX, maxX }] of Object.entries(columns)) {
    const nodes = page
      .filter((n: any) => n.x >= minX && n.x < maxX)
      .sort((a: any, b: any) => a.y - b.y)

    if (nodes.length === 0) continue
    console.log(`\n=== ${colName} ===`)

    let prevBottom = -Infinity
    let prevName = ''
    for (const n of nodes) {
      const bottom = n.y + n.height
      if (n.y < prevBottom - 2) {
        console.log(`  ⚠ OVERLAP: "${n.name}" (y:${n.y}) overlaps "${prevName}" (bottom:${prevBottom})`)
      }
      console.log(`  y:${n.y}-${bottom} "${n.name}" (${n.id}) ${n.type}`)
      if (bottom > prevBottom) {
        prevBottom = bottom
        prevName = n.name
      }
    }
  }

  agent.disconnect()
}

main().catch(console.error)
