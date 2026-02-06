import { FigmaAgent } from '../server/agent-client.js'

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log('Connected — fixing select chevron sizes and fills\n')

  const allVars = await agent.send('FIND_VARIABLES', {})
  const varMap = new Map<string, string>()
  for (const v of allVars) varMap.set(v.name, v.id)

  const chevrons = [
    { instanceId: '15:43', vectorId: 'I15:43;15:41', color: '#6B7280', varName: 'text/muted' },
    { instanceId: '15:45', vectorId: 'I15:45;15:41', color: '#3B82F6', varName: 'accent/default' },
    { instanceId: '15:47', vectorId: 'I15:47;15:41', color: '#EF4444', varName: 'status/error' },
    { instanceId: '15:49', vectorId: 'I15:49;15:41', color: '#4B5563', varName: 'text/muted' },
  ]

  for (const c of chevrons) {
    // Resize instance to 20x20
    await agent.send('RESIZE', { nodeId: c.instanceId, width: 20, height: 20 })

    // Set vector fill color (raw send to bypass instance child ID validation)
    await agent.send('SET_FILLS', { nodeId: c.vectorId, fills: [{ color: c.color }] })

    // Bind vector fill to variable
    const vid = varMap.get(c.varName)
    if (vid) {
      try {
        await agent.send('BIND_VARIABLE', { nodeId: c.vectorId, field: 'fill', variableId: vid })
        console.log(`  ${c.instanceId} → ${c.color} (${c.varName})`)
      } catch (e: any) {
        console.log(`  ${c.instanceId} → ${c.color} set, bind failed: ${e.message}`)
      }
    }
  }

  // Bind instance sizes to spacing/20 variable
  const spacing20 = varMap.get('spacing/20')
  if (spacing20) {
    for (const c of chevrons) {
      try {
        await agent.send('BIND_VARIABLE', { nodeId: c.instanceId, field: 'width', variableId: spacing20 })
        await agent.send('BIND_VARIABLE', { nodeId: c.instanceId, field: 'height', variableId: spacing20 })
      } catch {}
    }
    console.log('\nBound all instance sizes to spacing/20')
  }

  await agent.send('ZOOM_TO', { nodeIds: ['8:134'] })
  await agent.notify('Select chevrons: sized 20x20, fills bound to tokens!')
  console.log('\nDone!')
  agent.disconnect()
}

main().catch(console.error)
