import { FigmaAgent } from '../server/agent-client.js'

interface ColorFix {
  nodeId: string
  field: 'fill' | 'stroke'
  varName: string
}

const fixes: ColorFix[] = [
  // === Atoms / Button / Primary — text labels are white on blue ===
  { nodeId: '5:562', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:564', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:566', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:568', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:570', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:572', field: 'fill', varName: 'text/primary' },

  // === Atoms / Button / Secondary — #F9FAFB text ===
  { nodeId: '5:576', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:578', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:580', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:582', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:584', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:586', field: 'fill', varName: 'text/primary' },

  // === Atoms / Button / Ghost — mixed: muted default, primary on hover/active ===
  { nodeId: '5:590', field: 'fill', varName: 'text/secondary' },
  { nodeId: '5:592', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:594', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:596', field: 'fill', varName: 'text/secondary' },
  { nodeId: '5:598', field: 'fill', varName: 'text/secondary' },
  { nodeId: '5:600', field: 'fill', varName: 'text/secondary' },

  // === Atoms / Badge — status text colors ===
  { nodeId: '5:605', field: 'fill', varName: 'status/success' },
  { nodeId: '5:608', field: 'fill', varName: 'status/warning' },
  { nodeId: '5:611', field: 'fill', varName: 'status/error' },

  // === Molecules / Nav Item ===
  { nodeId: '5:615', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:616', field: 'fill', varName: 'text/secondary' },
  { nodeId: '5:618', field: 'fill', varName: 'text/secondary' },
  { nodeId: '5:619', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:621', field: 'fill', varName: 'accent/default' },
  { nodeId: '5:622', field: 'fill', varName: 'text/primary' },

  // === Atoms / Input ===
  { nodeId: '5:626', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:628', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:630', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:632', field: 'fill', varName: 'text/muted' },

  // === Organisms / Contract Card ===
  // Default state
  { nodeId: '5:636', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:637', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:639', field: 'fill', varName: 'status/success' },
  { nodeId: '5:640', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:641', field: 'fill', varName: 'text/muted' },
  // Hover state
  { nodeId: '5:643', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:644', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:646', field: 'fill', varName: 'status/success' },
  { nodeId: '5:647', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:648', field: 'fill', varName: 'text/muted' },
  // Selected state
  { nodeId: '5:650', field: 'fill', varName: 'text/primary' },
  { nodeId: '5:651', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:653', field: 'fill', varName: 'status/success' },
  { nodeId: '5:654', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:655', field: 'fill', varName: 'text/muted' },

  // === Atoms / Button / Icon Primary — loading spinner stroke ===
  { nodeId: '8:70', field: 'stroke', varName: 'text/primary' },

  // === Atoms / Select ===
  // Default
  { nodeId: '8:114', field: 'fill', varName: 'bg/secondary' },
  { nodeId: '8:114', field: 'stroke', varName: 'border/default' },
  { nodeId: '8:115', field: 'fill', varName: 'text/muted' },
  // Focused
  { nodeId: '8:119', field: 'fill', varName: 'bg/secondary' },
  { nodeId: '8:119', field: 'stroke', varName: 'accent/default' },
  { nodeId: '8:120', field: 'fill', varName: 'text/primary' },
  // Error
  { nodeId: '8:124', field: 'fill', varName: 'bg/secondary' },
  { nodeId: '8:124', field: 'stroke', varName: 'status/error' },
  { nodeId: '8:125', field: 'fill', varName: 'text/primary' },
  // Disabled
  { nodeId: '8:129', field: 'fill', varName: 'bg/secondary' },
  { nodeId: '8:129', field: 'stroke', varName: 'border/default' },
  { nodeId: '8:130', field: 'fill', varName: 'text/muted' },

  // === Molecules / Window Chrome ===
  { nodeId: '5:528', field: 'fill', varName: 'text/muted' },

  // === Organisms / Code Block ===
  // Line numbers (#4B5563 → text/muted)
  { nodeId: '5:531', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:533', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:535', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:537', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:538', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:540', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:542', field: 'fill', varName: 'text/muted' },
  // Import/keyword lines (#93C5FD → accent/muted)
  { nodeId: '5:532', field: 'fill', varName: 'accent/muted' },
  { nodeId: '5:541', field: 'fill', varName: 'accent/muted' },
  // Code lines (#D1D5DB → text/secondary)
  { nodeId: '5:534', field: 'fill', varName: 'text/secondary' },
  { nodeId: '5:536', field: 'fill', varName: 'text/secondary' },
  { nodeId: '5:539', field: 'fill', varName: 'text/secondary' },
  { nodeId: '5:543', field: 'fill', varName: 'text/secondary' },

  // === Molecules / Status Bar ===
  { nodeId: '5:546', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:547', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:548', field: 'fill', varName: 'text/muted' },
  { nodeId: '5:550', field: 'fill', varName: 'status/success' },
]

async function main(): Promise<void> {
  const agent = new FigmaAgent({ timeout: 30_000 })
  await agent.connect()
  console.log(`Connected — binding ${fixes.length} unbound colors\n`)

  const allVars = await agent.send('FIND_VARIABLES', {})
  const varMap = new Map<string, string>()
  for (const v of allVars) varMap.set(v.name, v.id)

  let bound = 0
  let failed = 0

  for (const fix of fixes) {
    const vid = varMap.get(fix.varName)
    if (!vid) {
      console.log(`  SKIP: variable "${fix.varName}" not found`)
      failed++
      continue
    }
    try {
      await agent.send('BIND_VARIABLE', { nodeId: fix.nodeId, field: fix.field, variableId: vid })
      bound++
    } catch (e: any) {
      console.log(`  FAIL: ${fix.nodeId} ${fix.field} → ${fix.varName}: ${e.message}`)
      failed++
    }
  }

  console.log(`\nBound: ${bound}/${fixes.length}`)
  if (failed > 0) console.log(`Failed: ${failed}`)

  await agent.notify(`Color audit complete: ${bound} colors bound to variables!`)
  console.log('Done!')
  agent.disconnect()
}

main().catch(console.error)
