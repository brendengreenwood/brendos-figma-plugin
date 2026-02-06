import { WebSocketServer, WebSocket } from 'ws'
import { randomUUID } from 'crypto'
import { spawn, ChildProcess } from 'child_process'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs'
import { join } from 'path'
import type {
  PluginHandshake,
  AgentHandshake,
  ControlHandshake,
  PluginSession,
  AgentSession,
  RelayEvent,
  RelayEventType,
  ControlRequest,
  ControlResponse,
  RelayStatus,
  LaunchAgentParams,
} from './types.js'

const DEFAULT_PORT = 9090
const MESSAGE_BUFFER_SIZE = 20
const EVENT_LOG_SIZE = 500

interface TrackedClient {
  ws: WebSocket
  type: 'plugin' | 'agent' | 'control'
  id: string
}

interface PluginClient extends TrackedClient {
  type: 'plugin'
  session: PluginSession
}

interface AgentClient extends TrackedClient {
  type: 'agent'
  session: AgentSession
  process?: ChildProcess
}

interface ControlClient extends TrackedClient {
  type: 'control'
  subscribedToEvents: boolean
}

export class RelayServer {
  private wss: WebSocketServer | null = null
  private port: number
  private startedAt: number = Date.now()

  private pluginClients = new Map<string, PluginClient>()
  private agentClients = new Map<string, AgentClient>()
  private controlClients = new Map<string, ControlClient>()

  private pendingRequests = new Map<string, string>()
  private messageBuffers = new Map<string, string[]>()

  private eventLog: RelayEvent[] = []
  private clientCounter = 0
  private contextsPath: string

  private onEvent?: (event: RelayEvent) => void

  constructor(opts?: { port?: number; contextsPath?: string; onEvent?: (event: RelayEvent) => void }) {
    this.port = opts?.port ?? DEFAULT_PORT
    this.contextsPath = opts?.contextsPath ?? join(process.cwd(), 'contexts')
    this.onEvent = opts?.onEvent
  }

  start(): Promise<void> {
    return new Promise((resolve) => {
      this.startedAt = Date.now()
      this.wss = new WebSocketServer({ port: this.port }, () => {
        this.log(`Relay server listening on ws://localhost:${this.port}`)
        resolve()
      })

      this.wss.on('connection', (ws) => this.handleConnection(ws))
    })
  }

  stop(): void {
    for (const [, agent] of this.agentClients) {
      if (agent.process) {
        agent.process.kill()
      }
    }
    this.wss?.close()
    this.wss = null
  }

  getStatus(): RelayStatus {
    return {
      plugins: Array.from(this.pluginClients.values()).map(p => p.session),
      agents: Array.from(this.agentClients.values()).map(a => a.session),
      pendingRequests: this.pendingRequests.size,
      eventLogSize: this.eventLog.length,
      uptime: Date.now() - this.startedAt,
    }
  }

  getEventLog(): RelayEvent[] {
    return [...this.eventLog]
  }

  private log(msg: string): void {
    console.log(`[relay ${new Date().toISOString()}] ${msg}`)
  }

  private emit(type: RelayEventType, data: Record<string, unknown>): void {
    const event: RelayEvent = {
      type,
      timestamp: new Date().toISOString(),
      data,
    }

    this.eventLog.push(event)
    if (this.eventLog.length > EVENT_LOG_SIZE) {
      this.eventLog.shift()
    }

    this.onEvent?.(event)

    for (const [, ctrl] of this.controlClients) {
      if (ctrl.subscribedToEvents && ctrl.ws.readyState === WebSocket.OPEN) {
        ctrl.ws.send(JSON.stringify({ type: 'event', event }))
      }
    }
  }

  private findPluginForAgent(agentSessionId: string | null): PluginClient | null {
    if (agentSessionId) {
      for (const [, plugin] of this.pluginClients) {
        if (plugin.session.sessionId === agentSessionId) {
          return plugin
        }
      }
      return null
    }

    if (this.pluginClients.size === 1) {
      return this.pluginClients.values().next().value ?? null
    }

    return null
  }

  private notifyPluginAboutAgents(pluginClient: PluginClient): void {
    if (pluginClient.ws.readyState !== WebSocket.OPEN) return

    const scopedAgents = Array.from(this.agentClients.values()).filter(
      a => a.session.pluginSessionId === pluginClient.session.sessionId
        || (a.session.pluginSessionId === null && this.pluginClients.size === 1)
    )

    pluginClient.ws.send(JSON.stringify({ agentConnected: scopedAgents.length > 0 }))
  }

  private handleConnection(ws: WebSocket): void {
    const clientId = `client-${++this.clientCounter}`
    let identified = false

    this.log(`New connection: ${clientId}`)

    ws.on('message', (raw) => {
      let data: any
      try {
        data = JSON.parse(raw.toString())
      } catch {
        ws.send(JSON.stringify({ error: 'Invalid JSON' }))
        return
      }

      if (!identified) {
        this.handleIdentification(ws, clientId, data)
        identified = true
        return
      }

      const plugin = this.pluginClients.get(clientId)
      if (plugin) {
        this.handlePluginMessage(plugin, data)
        return
      }

      const agent = this.agentClients.get(clientId)
      if (agent) {
        this.handleAgentMessage(agent, data)
        return
      }

      const control = this.controlClients.get(clientId)
      if (control) {
        this.handleControlMessage(control, data)
        return
      }
    })

    ws.on('close', () => this.handleDisconnect(clientId))

    ws.on('error', (err) => {
      this.log(`WebSocket error on ${clientId}: ${err.message}`)
    })
  }

  private handleIdentification(ws: WebSocket, clientId: string, data: any): void {
    if (data.type === 'plugin') {
      const handshake = data as PluginHandshake
      const sessionId = `plugin-${randomUUID().slice(0, 8)}`

      const session: PluginSession = {
        sessionId,
        clientId,
        fileName: handshake.fileInfo?.fileName ?? 'Unknown',
        editorType: handshake.fileInfo?.editorType ?? 'figma',
        currentPageName: handshake.fileInfo?.currentPageName,
        connectedAt: new Date().toISOString(),
      }

      const pluginClient: PluginClient = { ws, type: 'plugin', id: clientId, session }
      this.pluginClients.set(clientId, pluginClient)

      ws.send(JSON.stringify({ type: 'session_assigned', sessionId }))

      this.log(`Plugin connected: ${clientId} → session ${sessionId} (${session.fileName})`)
      this.emit('plugin_connected', { sessionId, fileName: session.fileName, editorType: session.editorType })

      this.flushBuffer(sessionId, pluginClient)
      this.notifyPluginAboutAgents(pluginClient)
      return
    }

    if (data.type === 'agent') {
      const handshake = data as AgentHandshake
      const sessionId = `agent-${randomUUID().slice(0, 8)}`
      let pluginSessionId = handshake.pluginSessionId ?? null

      if (!pluginSessionId && this.pluginClients.size === 1) {
        const onlyPlugin = this.pluginClients.values().next().value
        if (onlyPlugin) {
          pluginSessionId = onlyPlugin.session.sessionId
        }
      }

      const session: AgentSession = {
        sessionId,
        clientId,
        provider: handshake.provider ?? 'unknown',
        pluginSessionId,
        connectedAt: new Date().toISOString(),
      }

      const agentClient: AgentClient = { ws, type: 'agent', id: clientId, session }
      this.agentClients.set(clientId, agentClient)

      this.log(`Agent connected: ${clientId} → session ${sessionId} (scoped: ${pluginSessionId ?? 'auto'})`)
      this.emit('agent_connected', { sessionId, provider: session.provider, pluginSessionId })

      if (pluginSessionId) {
        const targetPlugin = this.findPluginForAgent(pluginSessionId)
        if (targetPlugin) {
          ws.send(JSON.stringify({
            type: 'session_info',
            sessionId: targetPlugin.session.sessionId,
            fileName: targetPlugin.session.fileName,
            editorType: targetPlugin.session.editorType,
            currentPageName: targetPlugin.session.currentPageName,
          }))
          this.notifyPluginAboutAgents(targetPlugin)
          this.emit('session_scoped', { agentSession: sessionId, pluginSession: pluginSessionId })
        }
      }
      return
    }

    if (data.type === 'control') {
      const controlClient: ControlClient = { ws, type: 'control', id: clientId, subscribedToEvents: false }
      this.controlClients.set(clientId, controlClient)
      this.log(`Control client connected: ${clientId}`)
      return
    }

    ws.send(JSON.stringify({ error: 'First message must identify client type: { "type": "plugin" | "agent" | "control" }' }))
  }

  private handlePluginMessage(plugin: PluginClient, data: any): void {
    if (data.type === 'page_changed') {
      plugin.session.currentPageName = data.pageName
      return
    }

    if (data.action === 'launch_agent') {
      const provider = data.provider ?? 'claude-code'
      try {
        const result = this.launchAgent({
          pluginSessionId: plugin.session.sessionId,
          provider,
        })
        if (plugin.ws.readyState === WebSocket.OPEN) {
          plugin.ws.send(JSON.stringify({ type: 'launch_result', success: true, ...result }))
        }
      } catch (err: any) {
        if (plugin.ws.readyState === WebSocket.OPEN) {
          plugin.ws.send(JSON.stringify({ type: 'launch_result', success: false, error: err.message }))
        }
      }
      return
    }

    if (data.id) {
      const agentClientId = this.pendingRequests.get(data.id)
      if (agentClientId) {
        const agent = this.agentClients.get(agentClientId)
        if (agent && agent.ws.readyState === WebSocket.OPEN) {
          agent.ws.send(JSON.stringify(data))
        }
        this.pendingRequests.delete(data.id)

        this.emit('command_response', {
          requestId: data.id,
          success: data.success,
          pluginSession: plugin.session.sessionId,
        })
        return
      }
    }

    const scopedAgents = Array.from(this.agentClients.values()).filter(
      a => a.session.pluginSessionId === plugin.session.sessionId
    )
    for (const agent of scopedAgents) {
      if (agent.ws.readyState === WebSocket.OPEN) {
        agent.ws.send(JSON.stringify(data))
      }
    }
  }

  private handleAgentMessage(agent: AgentClient, data: any): void {
    if (data.id) {
      this.pendingRequests.set(data.id, agent.id)
    }

    this.emit('command_sent', {
      command: data.command,
      requestId: data.id,
      agentSession: agent.session.sessionId,
      pluginSession: agent.session.pluginSessionId,
    })

    const targetPlugin = this.findPluginForAgent(agent.session.pluginSessionId)
    if (targetPlugin && targetPlugin.ws.readyState === WebSocket.OPEN) {
      targetPlugin.ws.send(JSON.stringify(data))
    } else {
      const bufferKey = agent.session.pluginSessionId ?? '__unscoped'
      const buffer = this.messageBuffers.get(bufferKey) ?? []
      buffer.push(JSON.stringify(data))
      if (buffer.length > MESSAGE_BUFFER_SIZE) {
        buffer.shift()
      }
      this.messageBuffers.set(bufferKey, buffer)
      this.log(`Plugin offline — buffered message for ${bufferKey}`)
    }
  }

  private handleControlMessage(control: ControlClient, data: any): void {
    const req = data as ControlRequest
    if (!req.action) return

    let response: ControlResponse

    switch (req.action) {
      case 'status':
        response = { id: req.id, success: true, data: this.getStatus() }
        break

      case 'launch_agent': {
        const params = req.params as unknown as LaunchAgentParams | undefined
        if (!params?.pluginSessionId) {
          response = { id: req.id, success: false, error: 'pluginSessionId required' }
          break
        }
        try {
          const result = this.launchAgent(params)
          response = { id: req.id, success: true, data: result }
        } catch (err: any) {
          response = { id: req.id, success: false, error: err.message }
        }
        break
      }

      case 'subscribe_events':
        control.subscribedToEvents = true
        response = { id: req.id, success: true, data: { subscribed: true, backlog: this.eventLog.length } }
        break

      case 'save_context': {
        const fileKey = req.params?.fileKey as string
        const content = req.params?.content as string
        if (!fileKey || !content) {
          response = { id: req.id, success: false, error: 'fileKey and content required' }
          break
        }
        try {
          this.saveContext(fileKey, content)
          response = { id: req.id, success: true }
        } catch (err: any) {
          response = { id: req.id, success: false, error: err.message }
        }
        break
      }

      case 'load_context': {
        const key = req.params?.fileKey as string
        if (!key) {
          response = { id: req.id, success: false, error: 'fileKey required' }
          break
        }
        const ctx = this.loadContext(key)
        response = { id: req.id, success: true, data: { content: ctx } }
        break
      }

      default:
        response = { id: req.id, success: false, error: `Unknown action: ${req.action}` }
    }

    if (control.ws.readyState === WebSocket.OPEN) {
      control.ws.send(JSON.stringify(response))
    }
  }

  private handleDisconnect(clientId: string): void {
    const plugin = this.pluginClients.get(clientId)
    if (plugin) {
      this.pluginClients.delete(clientId)
      this.log(`Plugin disconnected: ${clientId} (session ${plugin.session.sessionId})`)
      this.emit('plugin_disconnected', { sessionId: plugin.session.sessionId, fileName: plugin.session.fileName })

      for (const [, agent] of this.agentClients) {
        if (agent.session.pluginSessionId === plugin.session.sessionId) {
          if (agent.ws.readyState === WebSocket.OPEN) {
            agent.ws.send(JSON.stringify({ agentConnected: false, pluginDisconnected: true }))
          }
        }
      }
      return
    }

    const agent = this.agentClients.get(clientId)
    if (agent) {
      this.agentClients.delete(clientId)
      this.log(`Agent disconnected: ${clientId} (session ${agent.session.sessionId})`)
      this.emit('agent_disconnected', { sessionId: agent.session.sessionId, provider: agent.session.provider })

      for (const [reqId, agId] of this.pendingRequests) {
        if (agId === clientId) this.pendingRequests.delete(reqId)
      }

      if (agent.session.pluginSessionId) {
        const targetPlugin = this.findPluginForAgent(agent.session.pluginSessionId)
        if (targetPlugin) this.notifyPluginAboutAgents(targetPlugin)
      }
      return
    }

    const control = this.controlClients.get(clientId)
    if (control) {
      this.controlClients.delete(clientId)
      this.log(`Control client disconnected: ${clientId}`)
    }
  }

  private flushBuffer(pluginSessionId: string, plugin: PluginClient): void {
    const buffer = this.messageBuffers.get(pluginSessionId) ?? this.messageBuffers.get('__unscoped') ?? []
    while (buffer.length > 0) {
      const msg = buffer.shift()!
      if (plugin.ws.readyState === WebSocket.OPEN) {
        plugin.ws.send(msg)
      }
    }
    this.messageBuffers.delete(pluginSessionId)
    this.messageBuffers.delete('__unscoped')
  }

  launchAgent(params: LaunchAgentParams): { agentId: string; provider: string } {
    const provider = params.provider ?? 'claude-code'
    const pluginSession = Array.from(this.pluginClients.values()).find(
      p => p.session.sessionId === params.pluginSessionId
    )

    if (!pluginSession) {
      throw new Error(`No plugin session found: ${params.pluginSessionId}`)
    }

    const fileKey = pluginSession.session.fileName.replace(/[^a-zA-Z0-9-_]/g, '-').toLowerCase()
    const projectContext = params.projectContext ?? this.loadContext(fileKey)
    const systemPrompt = this.buildAgentPrompt(pluginSession.session, projectContext)
    const agentId = `launched-${randomUUID().slice(0, 8)}`

    const env: Record<string, string> = {
      ...process.env as Record<string, string>,
      AI_CANVAS_BRIDGE_URL: `ws://localhost:${this.port}`,
      AI_CANVAS_BRIDGE_SESSION: params.pluginSessionId,
      AI_CANVAS_BRIDGE_FILE: pluginSession.session.fileName,
    }

    this.spawnTerminal(provider, systemPrompt, env, agentId, pluginSession.session.fileName)

    this.emit('agent_launched', {
      agentId,
      provider,
      pluginSession: params.pluginSessionId,
      fileName: pluginSession.session.fileName,
    })

    return { agentId, provider }
  }

  private spawnTerminal(
    provider: string,
    systemPrompt: string,
    env: Record<string, string>,
    agentId: string,
    fileName: string,
  ): void {
    const title = `AI Agent: ${fileName}`
    const platform = process.platform

    let agentCmd: string
    let agentArgs: string[]

    if (provider === 'claude-code') {
      agentCmd = 'claude'
      agentArgs = ['--system-prompt', systemPrompt]
    } else {
      agentCmd = 'npx'
      agentArgs = ['tsx', join(process.cwd(), 'examples', 'agent-task.ts')]
    }

    const fullCommand = [agentCmd, ...agentArgs.map(a => a.includes(' ') ? `"${a}"` : a)].join(' ')

    if (platform === 'win32') {
      this.spawnWindowsTerminal(title, agentCmd, agentArgs, fullCommand, env, agentId)
    } else if (platform === 'darwin') {
      this.spawnMacTerminal(fullCommand, env, agentId)
    } else {
      this.spawnLinuxTerminal(fullCommand, env, agentId)
    }
  }

  private spawnWindowsTerminal(
    title: string,
    cmd: string,
    args: string[],
    fullCommand: string,
    env: Record<string, string>,
    agentId: string,
  ): void {
    const envSetters = [
      `set "AI_CANVAS_BRIDGE_URL=${env.AI_CANVAS_BRIDGE_URL}"`,
      `set "AI_CANVAS_BRIDGE_SESSION=${env.AI_CANVAS_BRIDGE_SESSION}"`,
      `set "AI_CANVAS_BRIDGE_FILE=${env.AI_CANVAS_BRIDGE_FILE}"`,
    ].join(' && ')
    const cmdLine = `${envSetters} && ${fullCommand}`

    try {
      const child = spawn('wt.exe', [
        'new-tab', '--title', title, '--', 'cmd.exe', '/k', cmdLine,
      ], { detached: true, stdio: 'ignore', shell: false, env })
      child.unref()
      this.log(`[${agentId}] Opened in Windows Terminal`)
    } catch {
      this.log(`[${agentId}] Windows Terminal not found, falling back to cmd.exe`)
      const child = spawn('cmd.exe', [
        '/c', 'start', `"${title}"`, 'cmd.exe', '/k', cmdLine,
      ], { detached: true, stdio: 'ignore', shell: true, env })
      child.unref()
    }
  }

  private spawnMacTerminal(
    fullCommand: string,
    env: Record<string, string>,
    agentId: string,
  ): void {
    const envExports = [
      `export AI_CANVAS_BRIDGE_URL='${env.AI_CANVAS_BRIDGE_URL}'`,
      `export AI_CANVAS_BRIDGE_SESSION='${env.AI_CANVAS_BRIDGE_SESSION}'`,
      `export AI_CANVAS_BRIDGE_FILE='${env.AI_CANVAS_BRIDGE_FILE}'`,
    ].join('; ')
    const script = `tell application "Terminal" to do script "${envExports}; ${fullCommand.replace(/"/g, '\\"')}"`

    const child = spawn('osascript', ['-e', script], { detached: true, stdio: 'ignore' })
    child.unref()
    this.log(`[${agentId}] Opened in macOS Terminal`)
  }

  private spawnLinuxTerminal(
    fullCommand: string,
    env: Record<string, string>,
    agentId: string,
  ): void {
    const envPrefix = [
      `AI_CANVAS_BRIDGE_URL='${env.AI_CANVAS_BRIDGE_URL}'`,
      `AI_CANVAS_BRIDGE_SESSION='${env.AI_CANVAS_BRIDGE_SESSION}'`,
      `AI_CANVAS_BRIDGE_FILE='${env.AI_CANVAS_BRIDGE_FILE}'`,
    ].join(' ')
    const bashCmd = `${envPrefix} ${fullCommand}; exec bash`

    const terminals = ['x-terminal-emulator', 'gnome-terminal', 'konsole', 'xfce4-terminal', 'xterm']
    let launched = false

    for (const term of terminals) {
      try {
        let child: ChildProcess
        if (term === 'gnome-terminal') {
          child = spawn(term, ['--', 'bash', '-c', bashCmd], { detached: true, stdio: 'ignore' })
        } else if (term === 'konsole') {
          child = spawn(term, ['-e', 'bash', '-c', bashCmd], { detached: true, stdio: 'ignore' })
        } else {
          child = spawn(term, ['-e', `bash -c '${bashCmd.replace(/'/g, "'\\''")}'`], { detached: true, stdio: 'ignore', shell: true })
        }
        child.unref()
        this.log(`[${agentId}] Opened in ${term}`)
        launched = true
        break
      } catch {
        continue
      }
    }

    if (!launched) {
      this.log(`[${agentId}] No terminal emulator found`)
      throw new Error('No terminal emulator found. Install gnome-terminal, konsole, or xterm.')
    }
  }

  private buildAgentPrompt(session: PluginSession, projectContext: string | null): string {
    const lines = [
      `You are connected to a Figma file: "${session.fileName}" (${session.editorType}).`,
      `Use the FigmaAgent client from 'server/agent-client.ts' to send commands.`,
      `Connect with: new FigmaAgent({ url: process.env.AI_CANVAS_BRIDGE_URL })`,
      `The relay is at ws://localhost:${this.port}, session: ${session.sessionId}.`,
    ]

    if (session.currentPageName) {
      lines.push(`Current page: "${session.currentPageName}"`)
    }

    if (projectContext) {
      lines.push('', '--- Project Context ---', projectContext)
    }

    return lines.join('\n')
  }

  private saveContext(fileKey: string, content: string): void {
    if (!existsSync(this.contextsPath)) {
      mkdirSync(this.contextsPath, { recursive: true })
    }
    writeFileSync(join(this.contextsPath, `${fileKey}.md`), content, 'utf-8')
    this.emit('context_loaded', { fileKey, action: 'saved' })
  }

  private loadContext(fileKey: string): string | null {
    const filePath = join(this.contextsPath, `${fileKey}.md`)
    if (!existsSync(filePath)) return null
    const content = readFileSync(filePath, 'utf-8')
    this.emit('context_loaded', { fileKey, action: 'loaded' })
    return content
  }
}

const isDirectRun = process.argv[1] && (
  process.argv[1].endsWith('relay-v2.ts') || process.argv[1].endsWith('relay-v2.js')
)

if (isDirectRun) {
  const port = parseInt(process.env.RELAY_PORT ?? `${DEFAULT_PORT}`, 10)
  const relay = new RelayServer({ port })
  relay.start().then(() => {
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                 AI Canvas Bridge Relay v2                     ║
║                                                              ║
║  WebSocket server running on ws://localhost:${port}             ║
║                                                              ║
║  Features: Session management, control API, event system     ║
║                                                              ║
║  Client types:                                               ║
║    plugin  → { type: 'plugin', fileInfo: {...} }             ║
║    agent   → { type: 'agent', pluginSessionId: '...' }      ║
║    control → { type: 'control' }                             ║
║                                                              ║
║  Waiting for connections...                                   ║
╚══════════════════════════════════════════════════════════════╝
`)
  })
}

export default RelayServer
