import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — auditing ALL text nodes on page\n')

  const styles = await agent.getStyles()
  console.log('Available text styles:')
  for (const s of styles.textStyles) {
    console.log(`  "${s.name}" (${s.id}) → ${s.fontName.family} ${s.fontName.style} ${s.fontSize}px`)
  }

  const page = await agent.getPage(5)
  const unstyled: any[] = []
  let styledCount = 0

  function walk(node: any): void {
    if (node.type === 'TEXT') {
      // Skip instance children (I<id>;<id> format)
      if (node.id.startsWith('I')) return

      const hasStyle = !!(node as any).textStyleId
      if (hasStyle) {
        styledCount++
      } else {
        unstyled.push({
          id: node.id,
          text: node.characters?.substring(0, 60) || node.name,
          fontSize: node.fontSize,
          fontFamily: node.fontFamily,
          fontWeight: node.fontWeight,
        })
      }
    }
    for (const child of node.children || []) {
      walk(child)
    }
  }

  for (const node of page) {
    if (node.type === 'COMPONENT_SET' || node.type === 'COMPONENT') continue
    walk(node)
  }

  console.log(`\n=== STYLED: ${styledCount} ===`)
  console.log(`=== UNSTYLED: ${unstyled.length} ===\n`)

  for (const t of unstyled) {
    console.log(`  ${t.fontSize}px ${t.fontFamily} ${t.fontWeight} "${t.text}" (${t.id})`)
  }

  agent.disconnect()
}

main().catch(console.error)
