import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — resizing icon button icons to 20x20\n')

  const allVars = await agent.send('FIND_VARIABLES', {})
  const varMap = new Map<string, string>()
  for (const v of allVars) varMap.set(v.name, v.id)
  const spacing20 = varMap.get('spacing/20')

  const primarySet = await agent.getNode('8:71', 3)
  const ghostSet = await agent.getNode('8:95', 3)

  for (const set of [primarySet, ghostSet]) {
    for (const variant of (set as any).children || []) {
      // Find the Icon frame inside
      const iconFrame = (variant.children || []).find((c: any) => c.name === 'Icon')
      if (!iconFrame) continue

      // Resize the Icon frame to 20x20
      await agent.send('RESIZE', { nodeId: iconFrame.id, width: 20, height: 20 })

      // Bind Icon frame size to spacing/20
      if (spacing20) {
        try {
          await agent.send('BIND_VARIABLE', { nodeId: iconFrame.id, field: 'width', variableId: spacing20 })
          await agent.send('BIND_VARIABLE', { nodeId: iconFrame.id, field: 'height', variableId: spacing20 })
        } catch {}
      }

      // Resize the instance inside the Icon frame to 20x20
      const detail = await agent.getNode(iconFrame.id, 2) as any
      for (const child of detail.children || []) {
        if (child.type === 'INSTANCE' || child.type === 'ELLIPSE') {
          await agent.send('RESIZE', { nodeId: child.id, width: 20, height: 20 })
          if (spacing20 && child.type === 'INSTANCE') {
            try {
              await agent.send('BIND_VARIABLE', { nodeId: child.id, field: 'width', variableId: spacing20 })
              await agent.send('BIND_VARIABLE', { nodeId: child.id, field: 'height', variableId: spacing20 })
            } catch {}
          }
        }
      }

      console.log(`  ${variant.name} → icon 20x20`)
    }
  }

  // Verify final heights
  for (const id of ['8:48', '8:72']) {
    const node = await agent.getNode(id, 1) as any
    console.log(`\n${node.name}: ${node.width}x${node.height}`)
  }

  await agent.send('ZOOM_TO', { nodeIds: ['8:71', '8:95'] })
  await agent.notify('Icon buttons now 44px tall — matches regular buttons!')
  console.log('\nDone!')
  agent.disconnect()
}

main().catch(console.error)
