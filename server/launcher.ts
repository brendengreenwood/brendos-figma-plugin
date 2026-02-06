import { createInterface } from 'readline'
import { RelayServer } from './relay-v2.js'
import { SkillsManager } from './agent-client-v2.js'
import type { RelayEvent } from './types.js'

const COLORS = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
  bold: '\x1b[1m',
}

function c(color: keyof typeof COLORS, text: string): string {
  return `${COLORS[color]}${text}${COLORS.reset}`
}

function formatEvent(event: RelayEvent): string {
  const time = c('dim', new Date(event.timestamp).toLocaleTimeString('en-US', { hour12: false }))

  switch (event.type) {
    case 'plugin_connected':
      return `${time} ${c('green', '+')} Plugin ${c('bold', String(event.data.fileName))} (${event.data.sessionId})`
    case 'plugin_disconnected':
      return `${time} ${c('red', '-')} Plugin ${c('bold', String(event.data.fileName))} disconnected`
    case 'agent_connected':
      return `${time} ${c('green', '+')} Agent ${c('cyan', String(event.data.provider))} (${event.data.sessionId}) scoped→${event.data.pluginSessionId ?? 'auto'}`
    case 'agent_disconnected':
      return `${time} ${c('red', '-')} Agent ${c('cyan', String(event.data.provider))} disconnected`
    case 'agent_launched':
      return `${time} ${c('yellow', '⚡')} Launched ${c('cyan', String(event.data.provider))} → ${event.data.fileName}`
    case 'command_sent':
      return `${time} ${c('gray', '⟶')} ${c('blue', String(event.data.command))}`
    case 'command_response':
      return `${time} ${event.data.success ? c('green', '  ✓') : c('red', '  ✗')} [${event.data.requestId}]`
    case 'session_scoped':
      return `${time} ${c('cyan', '⊕')} Scoped agent→plugin: ${event.data.agentSession}→${event.data.pluginSession}`
    case 'context_loaded':
      return `${time} ${c('dim', '📄')} Context ${event.data.action}: ${event.data.fileKey}`
    default:
      return `${time} ${event.type}: ${JSON.stringify(event.data)}`
  }
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2))
  const port = args.port ?? 9090
  const autoLaunch = args['auto-launch'] ?? false
  const provider = args.provider ?? 'claude-code'

  const relay = new RelayServer({
    port,
    onEvent(event) {
      console.log(formatEvent(event))

      if (autoLaunch && event.type === 'plugin_connected' && event.data.sessionId) {
        console.log(c('yellow', `  Auto-launching ${provider} agent...`))
        try {
          relay.launchAgent({
            pluginSessionId: String(event.data.sessionId),
            provider,
          })
        } catch (err: any) {
          console.log(c('red', `  Launch failed: ${err.message}`))
        }
      }
    },
  })

  await relay.start()

  console.log(`
${c('bold', '╔══════════════════════════════════════════════════════════════╗')}
${c('bold', '║')}            ${c('cyan', 'AI Canvas Bridge')} ${c('dim', 'v2')}                           ${c('bold', '║')}
${c('bold', '║')}                                                              ${c('bold', '║')}
${c('bold', '║')}  Relay: ${c('green', `ws://localhost:${port}`)}                                ${c('bold', '║')}
${c('bold', '║')}  Auto-launch: ${autoLaunch ? c('green', 'ON') : c('dim', 'OFF')}                                         ${c('bold', '║')}
${c('bold', '║')}                                                              ${c('bold', '║')}
${c('bold', '║')}  Commands: ${c('dim', 'status | launch [id] | skills | quit')}           ${c('bold', '║')}
${c('bold', '╚══════════════════════════════════════════════════════════════╝')}
`)

  const rl = createInterface({ input: process.stdin, output: process.stdout })
  rl.setPrompt(c('dim', '> '))
  rl.prompt()

  rl.on('line', (line) => {
    const input = line.trim()
    if (!input) {
      rl.prompt()
      return
    }

    const [cmd, ...rest] = input.split(/\s+/)

    switch (cmd.toLowerCase()) {
      case 'status': {
        const status = relay.getStatus()
        console.log('')
        console.log(c('bold', '  Plugins:'))
        if (status.plugins.length === 0) {
          console.log(c('dim', '    (none)'))
        } else {
          for (const p of status.plugins) {
            console.log(`    ${c('green', '●')} ${p.sessionId} — ${c('bold', p.fileName)} (${p.editorType})`)
          }
        }
        console.log(c('bold', '  Agents:'))
        if (status.agents.length === 0) {
          console.log(c('dim', '    (none)'))
        } else {
          for (const a of status.agents) {
            console.log(`    ${c('cyan', '●')} ${a.sessionId} — ${a.provider} → ${a.pluginSessionId ?? 'unscoped'}`)
          }
        }
        console.log(`  ${c('dim', `Pending: ${status.pendingRequests} | Events: ${status.eventLogSize} | Uptime: ${Math.round(status.uptime / 1000)}s`)}`)
        console.log('')
        break
      }

      case 'launch': {
        const sessionId = rest[0]
        if (!sessionId) {
          const status = relay.getStatus()
          if (status.plugins.length === 1) {
            const pluginId = status.plugins[0].sessionId
            console.log(c('yellow', `  Launching ${provider} for ${pluginId}...`))
            try {
              const result = relay.launchAgent({ pluginSessionId: pluginId, provider })
              console.log(c('green', `  Launched: ${result.agentId}`))
            } catch (err: any) {
              console.log(c('red', `  Error: ${err.message}`))
            }
          } else if (status.plugins.length === 0) {
            console.log(c('red', '  No plugins connected'))
          } else {
            console.log(c('yellow', '  Multiple plugins — specify session ID:'))
            for (const p of status.plugins) {
              console.log(`    ${p.sessionId} — ${p.fileName}`)
            }
          }
        } else {
          try {
            const result = relay.launchAgent({ pluginSessionId: sessionId, provider })
            console.log(c('green', `  Launched: ${result.agentId}`))
          } catch (err: any) {
            console.log(c('red', `  Error: ${err.message}`))
          }
        }
        break
      }

      case 'skills': {
        const sm = new SkillsManager()
        const allSkills = sm.getAll()
        console.log('')
        console.log(c('bold', `  ${allSkills.length} skills loaded:`))
        for (const s of allSkills) {
          console.log(`    ${c('cyan', s.name)} — triggers: ${c('dim', s.triggers.join(', '))}`)
        }
        console.log('')
        break
      }

      case 'events': {
        const count = parseInt(rest[0] ?? '10', 10)
        const events = relay.getEventLog()
        const recent = events.slice(-count)
        console.log('')
        for (const e of recent) {
          console.log(`  ${formatEvent(e)}`)
        }
        console.log('')
        break
      }

      case 'quit':
      case 'exit':
        console.log(c('dim', 'Shutting down...'))
        relay.stop()
        process.exit(0)
        break

      default:
        console.log(c('dim', `  Unknown command: ${cmd}. Try: status, launch, skills, events, quit`))
    }

    rl.prompt()
  })

  rl.on('close', () => {
    relay.stop()
    process.exit(0)
  })
}

function parseArgs(argv: string[]): Record<string, any> {
  const result: Record<string, any> = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg.startsWith('--')) {
      const key = arg.slice(2)
      const next = argv[i + 1]
      if (next && !next.startsWith('--')) {
        result[key] = isNaN(Number(next)) ? next : Number(next)
        i++
      } else {
        result[key] = true
      }
    }
  }
  return result
}

main().catch((err) => {
  console.error('Fatal:', err)
  process.exit(1)
})
