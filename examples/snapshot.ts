import { FigmaAgent } from '../server/agent-client.js'
import { writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

async function main(): Promise<void> {
  const projectName = process.argv[2] || 'default'
  const agent = new FigmaAgent({ timeout: 30000 })
  await agent.connect()
  console.log(`Connected — snapshotting project: ${projectName}`)

  const snapshot: Record<string, unknown> = {
    project: projectName,
    timestamp: new Date().toISOString(),
  }

  // Page structure (depth 2 gives us components + their direct children)
  console.log('Reading page structure...')
  const page = await agent.getPage(2)
  snapshot.pageStructure = page.map((n: any) => ({
    id: n.id,
    name: n.name,
    type: n.type,
    x: n.x,
    y: n.y,
    width: n.width,
    height: n.height,
    children: n.children?.map((c: any) => ({
      id: c.id,
      name: c.name,
      type: c.type,
    })),
  }))

  // Component inventory
  console.log('Reading components...')
  const componentSets = page.filter((n: any) => n.type === 'COMPONENT_SET')
  const standaloneComponents = page.filter((n: any) => n.type === 'COMPONENT')

  snapshot.components = {
    sets: componentSets.map((s: any) => ({
      id: s.id,
      name: s.name,
      variants: s.children?.map((c: any) => c.name) || [],
    })),
    standalone: standaloneComponents.map((c: any) => ({
      id: c.id,
      name: c.name,
    })),
  }

  // Variables
  console.log('Reading variables...')
  const variables = await agent.getVariables()
  snapshot.variables = variables.map((collection: any) => ({
    id: collection.id,
    name: collection.name,
    modes: collection.modes,
    variables: collection.variables?.map((v: any) => ({
      id: v.id,
      name: v.name,
      type: v.resolvedType,
    })) || [],
  }))

  // Styles
  console.log('Reading styles...')
  const styles = await agent.getStyles()
  snapshot.styles = styles

  const outPath = join(__dirname, '..', 'snapshots', `${projectName}.json`)
  writeFileSync(outPath, JSON.stringify(snapshot, null, 2))
  console.log(`\nSnapshot saved to: snapshots/${projectName}.json`)

  // Print summary
  const totalVars = (snapshot.variables as any[]).reduce(
    (sum: number, c: any) => sum + c.variables.length, 0
  )
  console.log(`  Page nodes:      ${(snapshot.pageStructure as any[]).length}`)
  console.log(`  Component sets:  ${componentSets.length}`)
  console.log(`  Components:      ${standaloneComponents.length}`)
  console.log(`  Variable collections: ${(snapshot.variables as any[]).length}`)
  console.log(`  Total variables: ${totalVars}`)

  agent.disconnect()
}

main().catch(console.error)
