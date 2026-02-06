import { WebSocketServer, WebSocket } from 'ws'

const PORT = 9090
const MESSAGE_BUFFER_SIZE = 20

interface TrackedClient {
  ws: WebSocket
  type: 'plugin' | 'agent'
  id: string
}

const wss = new WebSocketServer({ port: PORT })

let pluginClient: TrackedClient | null = null
const agentClients = new Map<string, TrackedClient>()
const pendingRequests = new Map<string, string>()
const messageBuffer: string[] = []
let clientCounter = 0

function log(msg: string): void {
  console.log(`[relay ${new Date().toISOString()}] ${msg}`)
}

function notifyPluginAboutAgents(): void {
  if (!pluginClient || pluginClient.ws.readyState !== WebSocket.OPEN) return
  pluginClient.ws.send(JSON.stringify({ agentConnected: agentClients.size > 0 }))
}

function flushBufferToPlugin(): void {
  if (!pluginClient || pluginClient.ws.readyState !== WebSocket.OPEN) return
  while (messageBuffer.length > 0) {
    const msg = messageBuffer.shift()!
    pluginClient.ws.send(msg)
  }
}

wss.on('connection', (ws) => {
  const clientId = `client-${++clientCounter}`
  let identified = false

  log(`New connection: ${clientId}`)

  ws.on('message', (raw) => {
    let data: any
    try {
      data = JSON.parse(raw.toString())
    } catch {
      ws.send(JSON.stringify({ error: 'Invalid JSON' }))
      return
    }

    if (!identified) {
      if (data.type === 'plugin') {
        pluginClient = { ws, type: 'plugin', id: clientId }
        identified = true
        log(`Plugin connected: ${clientId}`)
        notifyPluginAboutAgents()
        flushBufferToPlugin()
        return
      }

      if (data.type === 'agent') {
        agentClients.set(clientId, { ws, type: 'agent', id: clientId })
        identified = true
        log(`Agent connected: ${clientId} (total agents: ${agentClients.size})`)
        notifyPluginAboutAgents()
        return
      }

      ws.send(JSON.stringify({ error: 'First message must identify client type: { "type": "plugin" | "agent" }' }))
      return
    }

    const client = pluginClient?.id === clientId
      ? pluginClient
      : agentClients.get(clientId)

    if (!client) return

    if (client.type === 'agent') {
      if (data.id) {
        pendingRequests.set(data.id, clientId)
      }

      const message = JSON.stringify(data)
      if (pluginClient && pluginClient.ws.readyState === WebSocket.OPEN) {
        pluginClient.ws.send(message)
      } else {
        messageBuffer.push(message)
        if (messageBuffer.length > MESSAGE_BUFFER_SIZE) {
          messageBuffer.shift()
        }
        log(`Plugin offline — buffered message (buffer size: ${messageBuffer.length})`)
      }
      return
    }

    if (client.type === 'plugin') {
      if (data.id) {
        const agentId = pendingRequests.get(data.id)
        if (agentId) {
          const agent = agentClients.get(agentId)
          if (agent && agent.ws.readyState === WebSocket.OPEN) {
            agent.ws.send(JSON.stringify(data))
          }
          pendingRequests.delete(data.id)
          return
        }
      }

      for (const [, agent] of agentClients) {
        if (agent.ws.readyState === WebSocket.OPEN) {
          agent.ws.send(JSON.stringify(data))
        }
      }
    }
  })

  ws.on('close', () => {
    if (pluginClient?.id === clientId) {
      log('Plugin disconnected')
      pluginClient = null
      for (const [, agent] of agentClients) {
        if (agent.ws.readyState === WebSocket.OPEN) {
          agent.ws.send(JSON.stringify({ agentConnected: false, pluginDisconnected: true }))
        }
      }
    } else if (agentClients.has(clientId)) {
      agentClients.delete(clientId)
      log(`Agent disconnected: ${clientId} (remaining agents: ${agentClients.size})`)
      notifyPluginAboutAgents()

      for (const [reqId, agId] of pendingRequests) {
        if (agId === clientId) pendingRequests.delete(reqId)
      }
    }
  })

  ws.on('error', (err) => {
    log(`WebSocket error on ${clientId}: ${err.message}`)
  })
})

log(`
╔══════════════════════════════════════════════════════════════╗
║                    AI Canvas Bridge Relay                    ║
║                                                              ║
║  WebSocket server running on ws://localhost:${PORT}             ║
║                                                              ║
║  Steps to connect:                                           ║
║                                                              ║
║  1. Open Figma → Plugins → Development → Import plugin       ║
║     from manifest → select plugin/manifest.json               ║
║                                                              ║
║  2. Run the plugin in Figma. The plugin UI will auto-connect  ║
║     to this relay server.                                     ║
║                                                              ║
║  3. Use the agent client to send commands:                    ║
║     import { FigmaAgent } from './agent-client'               ║
║     const agent = new FigmaAgent()                            ║
║     await agent.connect()                                     ║
║                                                              ║
║  Waiting for connections...                                   ║
╚══════════════════════════════════════════════════════════════╝
`)
