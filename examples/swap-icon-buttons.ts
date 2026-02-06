import { FigmaAgent } from '../server/agent-client.js'
import { readFileSync } from 'fs'
import { join } from 'path'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — swapping icon button icons to MDI flower')

  // Step 1: Import flower SVG as a local component
  const svgPath = join(process.cwd(), 'node_modules', '@mdi', 'svg', 'svg', 'flower.svg')
  const svgContent = readFileSync(svgPath, 'utf-8')

  const flowerCompId = await agent.importSvg({
    svgContent,
    name: 'Icons / Flower',
    asComponent: true,
    x: 2500,
    y: 300,
    size: 24,
  })
  console.log(`Created flower component: ${flowerCompId}`)

  // Step 2: Get both icon button component sets with full depth
  const primarySet = await agent.getNode('8:71', 3)
  const ghostSet = await agent.getNode('8:95', 3)

  interface VariantInfo {
    variantId: string
    variantName: string
    iconFrameId: string
    childIds: string[]
    isLoading: boolean
  }

  function extractVariants(set: any): VariantInfo[] {
    const variants: VariantInfo[] = []
    for (const variant of set.children || []) {
      const iconFrame = (variant.children || []).find((c: any) => c.name === 'Icon')
      if (!iconFrame) continue
      variants.push({
        variantId: variant.id,
        variantName: variant.name,
        iconFrameId: iconFrame.id,
        childIds: (iconFrame.children || []).map((c: any) => c.id),
        isLoading: variant.name.includes('Loading'),
      })
    }
    return variants
  }

  const primaryVariants = extractVariants(primarySet)
  const ghostVariants = extractVariants(ghostSet)
  const allVariants = [...primaryVariants, ...ghostVariants]

  console.log(`Primary variants: ${primaryVariants.length}`)
  console.log(`Ghost variants: ${ghostVariants.length}`)

  // Step 3: For each non-loading variant, swap geometric shapes for flower instance
  for (const v of allVariants) {
    if (v.isLoading) {
      console.log(`  Skipping ${v.variantName} (loading state)`)
      continue
    }

    // Delete old geometric shapes inside Icon frame
    for (const childId of v.childIds) {
      await agent.deleteNode(childId)
    }

    // Create flower instance inside the Icon frame
    const instanceId = await agent.createInstance(flowerCompId, 0, 0, v.iconFrameId)
    await agent.send('RESIZE', { nodeId: instanceId, width: 14, height: 14 })

    console.log(`  ${v.variantName} → flower instance ${instanceId}`)
  }

  // Step 4: Update the description label
  const descLabels = await agent.findNodes({ name: '6 states, geometric icons from primitives' })
  if (descLabels.length > 0) {
    await agent.send('SET_TEXT', {
      nodeId: descLabels[0].id,
      text: '6 states, swappable MDI icon instances',
      fontFamily: 'IBM Plex Mono',
      fontWeight: 'Regular',
    })
    console.log('Updated description label')
  }

  // Move the flower component offscreen so it doesn't clutter the canvas
  // but remains available as the default icon
  await agent.send('MOVE', { nodeId: flowerCompId, x: -500, y: -500 })

  await agent.send('ZOOM_TO', { nodeIds: ['8:71', '8:95'] })
  await agent.notify('Icon buttons updated with swappable MDI flower icons!')
  console.log('\nDone!')
  agent.disconnect()
}

main().catch(console.error)
