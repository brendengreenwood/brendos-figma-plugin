import WebSocket from 'ws'
import { randomUUID } from 'crypto'
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs'
import { join } from 'path'
import type {
  PluginRequest,
  PluginResponse,
  SerializedNode,
  CreateFrameOpts,
  CreateTextOpts,
  CreateRectangleOpts,
  CreateEllipseOpts,
  CreateComponentOpts,
  TextStyle,
  PaintShorthand,
  BatchCommand,
  BatchResult,
  CreateStickyOpts,
  CreateShapeWithTextOpts,
  CreateConnectorOpts,
  CreateSectionOpts,
  CreateTableOpts,
  CreateCodeBlockOpts,
  ExportResult,
  ExportSelectionResult,
  FileInfo,
  FileSnapshot,
  Transaction,
} from './types.js'

const DEFAULT_TIMEOUT = 10_000
const DEFAULT_URL = 'ws://localhost:9090'

type PendingRequest = {
  resolve: (data: any) => void
  reject: (err: Error) => void
  timer: ReturnType<typeof setTimeout>
}

// ─── Validation Utilities ───

const NODE_ID_PATTERN = /^\d+:\d+$/

function validateNodeId(nodeId: string, paramName: string = 'nodeId'): void {
  if (!nodeId || typeof nodeId !== 'string') {
    throw new Error(`${paramName} is required and must be a string`)
  }
  if (!NODE_ID_PATTERN.test(nodeId)) {
    throw new Error(`Invalid ${paramName} format: "${nodeId}". Expected format: "123:456"`)
  }
}

function validateHexColor(color: string): void {
  if (typeof color !== 'string') return
  const hexPattern = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/
  if (!hexPattern.test(color)) {
    throw new Error(`Invalid hex color: "${color}". Expected format: "#RGB" or "#RRGGBB"`)
  }
}

function validatePaints(paints: PaintShorthand[] | undefined): void {
  if (!paints) return
  for (const paint of paints) {
    if ('color' in paint && typeof paint.color === 'string') {
      validateHexColor(paint.color)
    }
  }
}

function validateRequired<T>(value: T | undefined, paramName: string): asserts value is T {
  if (value === undefined || value === null) {
    throw new Error(`${paramName} is required`)
  }
}

// ─── FigmaAgent Class ───

export class FigmaAgent {
  private ws: WebSocket | null = null
  private pending = new Map<string, PendingRequest>()
  private url: string
  private timeout: number
  private autoSnapshot: boolean
  private fileSnapshot: FileSnapshot | null = null
  private snapshotPath: string
  private sessionNodeIds: string[] = []
  private knownNodeIds = new Set<string>()

  constructor(opts?: { url?: string; timeout?: number; autoSnapshot?: boolean; snapshotPath?: string }) {
    this.url = opts?.url ?? DEFAULT_URL
    this.timeout = opts?.timeout ?? DEFAULT_TIMEOUT
    this.autoSnapshot = opts?.autoSnapshot ?? false
    this.snapshotPath = opts?.snapshotPath ?? join(process.cwd(), 'snapshots')
  }

  async connect(): Promise<FileSnapshot | void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.url)

      this.ws.on('open', async () => {
        this.ws!.send(JSON.stringify({ type: 'agent' }))

        if (this.autoSnapshot) {
          try {
            this.fileSnapshot = await this.createSnapshot()
            resolve(this.fileSnapshot)
          } catch (err) {
            resolve()
          }
        } else {
          resolve()
        }
      })

      this.ws.on('message', (raw) => {
        let data: any
        try {
          data = JSON.parse(raw.toString())
        } catch {
          return
        }

        if (data.agentConnected !== undefined || data.pluginDisconnected !== undefined) {
          return
        }

        const req = this.pending.get(data.id)
        if (!req) return

        clearTimeout(req.timer)
        this.pending.delete(data.id)

        if (data.success) {
          req.resolve(data.data)
        } else {
          req.reject(new Error(data.error ?? 'Command failed'))
        }
      })

      this.ws.on('error', (err) => {
        reject(err)
      })

      this.ws.on('close', () => {
        for (const [id, req] of this.pending) {
          clearTimeout(req.timer)
          req.reject(new Error('Connection closed'))
        }
        this.pending.clear()
      })
    })
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
  }

  send(command: string, params: Record<string, unknown> = {}): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('Not connected'))
        return
      }

      const id = randomUUID()
      const request: PluginRequest = { id, command, params }

      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error(`Command "${command}" timed out after ${this.timeout}ms`))
      }, this.timeout)

      this.pending.set(id, { resolve, reject, timer })
      this.ws.send(JSON.stringify(request))
    })
  }

  private trackNodeId(nodeId: string): void {
    this.knownNodeIds.add(nodeId)
    this.sessionNodeIds.push(nodeId)
  }

  // ─── Read Operations ───

  async getSelection(): Promise<SerializedNode[]> {
    return this.send('GET_SELECTION')
  }

  async getNode(nodeId: string, depth?: number): Promise<SerializedNode> {
    validateNodeId(nodeId)
    return this.send('GET_NODE', { nodeId, depth })
  }

  async getPage(depth?: number): Promise<SerializedNode[]> {
    return this.send('GET_PAGE', { depth })
  }

  async getStyles(): Promise<{
    paintStyles: any[]
    textStyles: any[]
    effectStyles: any[]
  }> {
    return this.send('GET_STYLES')
  }

  async getVariables(): Promise<any[]> {
    return this.send('GET_VARIABLES')
  }

  async findNodes(query: { name?: string; type?: string }): Promise<SerializedNode[]> {
    return this.send('FIND_NODES', query)
  }

  async exportNode(
    nodeId: string,
    format: 'PNG' | 'SVG' | 'JPG' | 'PDF' = 'PNG',
    scale: number = 1
  ): Promise<string> {
    validateNodeId(nodeId)
    return this.send('EXPORT_NODE', { nodeId, format, scale })
  }

  // ─── Screenshot Operations ───

  async exportViewport(
    format: 'PNG' | 'JPG' = 'PNG',
    scale: number = 1
  ): Promise<ExportResult> {
    return this.send('EXPORT_VIEWPORT', { format, scale })
  }

  async exportSelection(
    format: 'PNG' | 'JPG' = 'PNG',
    scale: number = 1,
    padding: number = 0
  ): Promise<ExportSelectionResult> {
    return this.send('EXPORT_SELECTION', { format, scale, padding })
  }

  async exportRegion(
    x: number,
    y: number,
    width: number,
    height: number,
    format: 'PNG' | 'JPG' = 'PNG',
    scale: number = 1
  ): Promise<ExportResult> {
    return this.send('EXPORT_REGION', { x, y, width, height, format, scale })
  }

  // ─── Create Operations ───

  async createFrame(opts: CreateFrameOpts): Promise<string> {
    if (opts.fills) validatePaints(opts.fills as PaintShorthand[])
    const id = await this.send('CREATE_FRAME', opts as any)
    this.trackNodeId(id)
    return id
  }

  async createText(opts: CreateTextOpts): Promise<string> {
    if (opts.fills) validatePaints(opts.fills)
    const id = await this.send('CREATE_TEXT', opts as any)
    this.trackNodeId(id)
    return id
  }

  async createRectangle(opts: CreateRectangleOpts): Promise<string> {
    if (opts.fills) validatePaints(opts.fills)
    const id = await this.send('CREATE_RECTANGLE', opts as any)
    this.trackNodeId(id)
    return id
  }

  async createEllipse(opts: CreateEllipseOpts): Promise<string> {
    if (opts.fills) validatePaints(opts.fills)
    const id = await this.send('CREATE_ELLIPSE', opts as any)
    this.trackNodeId(id)
    return id
  }

  async createComponent(opts: CreateComponentOpts): Promise<string> {
    const id = await this.send('CREATE_COMPONENT', opts as any)
    this.trackNodeId(id)
    return id
  }

  async createInstance(componentId: string, x: number, y: number, parentId?: string): Promise<string> {
    validateNodeId(componentId, 'componentId')
    if (parentId) validateNodeId(parentId, 'parentId')
    const id = await this.send('CREATE_INSTANCE', { componentId, x, y, parentId })
    this.trackNodeId(id)
    return id
  }

  // ─── Modify Operations ───

  async setProperty(nodeId: string, property: string, value: unknown): Promise<void> {
    validateNodeId(nodeId)
    validateRequired(property, 'property')
    return this.send('SET_PROPERTY', { nodeId, property, value })
  }

  async setFills(nodeId: string, fills: PaintShorthand[]): Promise<void> {
    validateNodeId(nodeId)
    validatePaints(fills)
    return this.send('SET_FILLS', { nodeId, fills })
  }

  async setStrokes(
    nodeId: string,
    strokes: PaintShorthand[],
    strokeWeight?: number,
    strokeAlign?: 'INSIDE' | 'OUTSIDE' | 'CENTER'
  ): Promise<void> {
    validateNodeId(nodeId)
    validatePaints(strokes)
    return this.send('SET_STROKES', { nodeId, strokes, strokeWeight, strokeAlign })
  }

  async setEffects(nodeId: string, effects: any[]): Promise<void> {
    validateNodeId(nodeId)
    return this.send('SET_EFFECTS', { nodeId, effects })
  }

  async setText(nodeId: string, text: string, style?: TextStyle): Promise<void> {
    validateNodeId(nodeId)
    return this.send('SET_TEXT', { nodeId, text, ...style })
  }

  async resize(nodeId: string, width: number, height: number): Promise<void> {
    validateNodeId(nodeId)
    return this.send('RESIZE', { nodeId, width, height })
  }

  async move(nodeId: string, x: number, y: number): Promise<void> {
    validateNodeId(nodeId)
    return this.send('MOVE', { nodeId, x, y })
  }

  async reparent(nodeId: string, newParentId: string, index?: number): Promise<void> {
    validateNodeId(nodeId)
    validateNodeId(newParentId, 'newParentId')
    return this.send('REPARENT', { nodeId, newParentId, index })
  }

  async setConstraints(nodeId: string, horizontal: string, vertical: string): Promise<void> {
    validateNodeId(nodeId)
    return this.send('SET_CONSTRAINTS', { nodeId, horizontal, vertical })
  }

  async setCornerRadius(nodeId: string, radius: number | [number, number, number, number]): Promise<void> {
    validateNodeId(nodeId)
    return this.send('SET_CORNER_RADIUS', { nodeId, radius })
  }

  async createAutoLayout(
    nodeId: string,
    direction: 'HORIZONTAL' | 'VERTICAL',
    spacing?: number,
    padding?: number | { top?: number; right?: number; bottom?: number; left?: number }
  ): Promise<void> {
    validateNodeId(nodeId)
    return this.send('CREATE_AUTO_LAYOUT', { nodeId, direction, spacing, padding })
  }

  // ─── Organize Operations ───

  async deleteNode(nodeId: string): Promise<void> {
    validateNodeId(nodeId)
    return this.send('DELETE_NODE', { nodeId })
  }

  async duplicateNode(nodeId: string): Promise<string> {
    validateNodeId(nodeId)
    const id = await this.send('DUPLICATE_NODE', { nodeId })
    this.trackNodeId(id)
    return id
  }

  async setSelection(nodeIds: string[]): Promise<void> {
    for (const id of nodeIds) validateNodeId(id)
    return this.send('SET_SELECTION', { nodeIds })
  }

  async groupNodes(nodeIds: string[], name?: string): Promise<string> {
    for (const id of nodeIds) validateNodeId(id)
    const id = await this.send('GROUP_NODES', { nodeIds, name })
    this.trackNodeId(id)
    return id
  }

  async zoomTo(nodeIds: string[]): Promise<void> {
    for (const id of nodeIds) validateNodeId(id)
    return this.send('ZOOM_TO', { nodeIds })
  }

  async notify(message: string): Promise<void> {
    return this.send('NOTIFY', { message })
  }

  // ─── Context & File Info ───

  async getEditorType(): Promise<{ editorType: string }> {
    return this.send('GET_EDITOR_TYPE')
  }

  async getFileInfo(): Promise<FileInfo> {
    return this.send('GET_FILE_INFO')
  }

  // ─── Snapshot System ───

  async createSnapshot(): Promise<FileSnapshot> {
    const [fileInfo, page, variables, styles] = await Promise.all([
      this.getFileInfo(),
      this.getPage(2),
      this.getVariables().catch(() => []),
      this.getStyles().catch(() => ({ paintStyles: [], textStyles: [], effectStyles: [] }))
    ])

    const componentSets = page.filter(n => n.type === 'COMPONENT_SET')
    const standaloneComponents = page.filter(n => n.type === 'COMPONENT')

    this.fileSnapshot = {
      fileName: fileInfo.fileName,
      timestamp: new Date().toISOString(),
      editorType: fileInfo.editorType,
      pageStructure: page.map(n => ({
        id: n.id,
        name: n.name,
        type: n.type,
        x: n.x,
        y: n.y,
        width: n.width,
        height: n.height,
        rotation: n.rotation,
        opacity: n.opacity,
        visible: n.visible,
        locked: n.locked,
        children: n.children?.map(c => ({
          id: c.id,
          name: c.name,
          type: c.type,
          x: c.x,
          y: c.y,
          width: c.width,
          height: c.height,
          rotation: c.rotation,
          opacity: c.opacity,
          visible: c.visible,
          locked: c.locked,
        }))
      })),
      components: {
        sets: componentSets.map(s => ({
          id: s.id,
          name: s.name,
          variants: s.children?.map(c => c.name) || []
        })),
        standalone: standaloneComponents.map(c => ({
          id: c.id,
          name: c.name
        }))
      },
      variables: variables.map((c: any) => ({
        id: c.id,
        name: c.name,
        modes: c.modes,
        variables: c.variables?.map((v: any) => ({
          id: v.id,
          name: v.name,
          type: v.resolvedType
        })) || []
      })),
      styles
    }

    return this.fileSnapshot
  }

  getSnapshot(): FileSnapshot | null {
    return this.fileSnapshot
  }

  setSnapshotPath(path: string): void {
    this.snapshotPath = path
  }

  async saveSnapshot(filename?: string): Promise<string> {
    const snapshot = this.fileSnapshot || await this.createSnapshot()
    const name = filename ?? snapshot.fileName.replace(/[^a-zA-Z0-9-_]/g, '-')

    if (!existsSync(this.snapshotPath)) {
      mkdirSync(this.snapshotPath, { recursive: true })
    }

    const filePath = join(this.snapshotPath, `${name}.json`)
    writeFileSync(filePath, JSON.stringify(snapshot, null, 2))
    return filePath
  }

  loadSnapshot(filename: string): FileSnapshot | null {
    const filePath = join(this.snapshotPath, `${filename}.json`)

    if (!existsSync(filePath)) {
      return null
    }

    const content = readFileSync(filePath, 'utf-8')
    this.fileSnapshot = JSON.parse(content)
    return this.fileSnapshot
  }

  // ─── Session Tracking ───

  getSessionNodes(): string[] {
    return [...this.sessionNodeIds]
  }

  async cleanupSession(): Promise<void> {
    for (const nodeId of this.sessionNodeIds.reverse()) {
      try {
        await this.deleteNode(nodeId)
      } catch {
        // Node may already be deleted
      }
    }
    this.sessionNodeIds = []
  }

  // ─── FigJam Create Operations ───

  async createSticky(opts: CreateStickyOpts): Promise<string> {
    if (opts.color) validateHexColor(opts.color)
    const id = await this.send('CREATE_STICKY', opts as any)
    this.trackNodeId(id)
    return id
  }

  async createShapeWithText(opts: CreateShapeWithTextOpts): Promise<string> {
    if (opts.color) validateHexColor(opts.color)
    const id = await this.send('CREATE_SHAPE_WITH_TEXT', opts as any)
    this.trackNodeId(id)
    return id
  }

  async createConnector(opts: CreateConnectorOpts): Promise<string> {
    if (opts.startNodeId) validateNodeId(opts.startNodeId, 'startNodeId')
    if (opts.endNodeId) validateNodeId(opts.endNodeId, 'endNodeId')
    const id = await this.send('CREATE_CONNECTOR', opts as any)
    this.trackNodeId(id)
    return id
  }

  async createSection(opts: CreateSectionOpts): Promise<string> {
    const id = await this.send('CREATE_SECTION', opts as any)
    this.trackNodeId(id)
    return id
  }

  async createTable(opts: CreateTableOpts): Promise<string> {
    const id = await this.send('CREATE_TABLE', opts as any)
    this.trackNodeId(id)
    return id
  }

  async createCodeBlock(opts: CreateCodeBlockOpts): Promise<string> {
    const id = await this.send('CREATE_CODE_BLOCK', opts as any)
    this.trackNodeId(id)
    return id
  }

  // ─── FigJam Modify Operations ───

  async setFigjamText(nodeId: string, text: string, cell?: { row: number; col: number }): Promise<void> {
    validateNodeId(nodeId)
    return this.send('SET_FIGJAM_TEXT', {
      nodeId,
      text,
      row: cell ? cell.row : undefined,
      col: cell ? cell.col : undefined,
    })
  }

  // ─── SVG Import ───

  async importSvg(opts: {
    svgContent: string
    name?: string
    asComponent?: boolean
    parentId?: string
    x?: number
    y?: number
    size?: number
  }): Promise<string> {
    if (opts.parentId) validateNodeId(opts.parentId, 'parentId')
    const id = await this.send('IMPORT_SVG', opts as any)
    this.trackNodeId(id)
    return id
  }

  // ─── Library & Instance Operations ───

  async importComponentByKey(key: string, x?: number, y?: number, parentId?: string): Promise<string> {
    if (parentId) validateNodeId(parentId, 'parentId')
    const id = await this.send('IMPORT_COMPONENT_BY_KEY', { key, x, y, parentId })
    this.trackNodeId(id)
    return id
  }

  async swapInstance(instanceId: string, componentKey: string): Promise<void> {
    validateNodeId(instanceId, 'instanceId')
    return this.send('SWAP_INSTANCE', { instanceId, componentKey })
  }

  async getComponentKeys(name?: string): Promise<Array<{ id: string; name: string; key: string }>> {
    return this.send('GET_COMPONENT_KEYS', { name })
  }

  // ─── Layout Helpers ───

  async createAutoLayoutFrame(opts: {
    name?: string
    x: number
    y: number
    width: number
    height: number
    direction: 'HORIZONTAL' | 'VERTICAL'
    spacing?: number
    padding?: number | { top?: number; right?: number; bottom?: number; left?: number }
    fills?: PaintShorthand[]
    cornerRadius?: number
    parentId?: string
  }): Promise<string> {
    if (opts.fills) validatePaints(opts.fills)
    if (opts.parentId) validateNodeId(opts.parentId, 'parentId')

    const frameId = await this.createFrame({
      name: opts.name,
      x: opts.x,
      y: opts.y,
      width: opts.width,
      height: opts.height,
      parentId: opts.parentId
    })

    await this.createAutoLayout(frameId, opts.direction, opts.spacing, opts.padding)

    if (opts.fills) {
      await this.setFills(frameId, opts.fills)
    }
    if (opts.cornerRadius !== undefined) {
      await this.setCornerRadius(frameId, opts.cornerRadius)
    }

    return frameId
  }

  async createCard(opts: {
    x: number
    y: number
    width: number
    title?: string
    body?: string
    bgColor?: string
    cornerRadius?: number
    padding?: number
    spacing?: number
    parentId?: string
  }): Promise<{ frameId: string; titleId?: string; bodyId?: string }> {
    if (opts.bgColor) validateHexColor(opts.bgColor)
    if (opts.parentId) validateNodeId(opts.parentId, 'parentId')

    const frameId = await this.createAutoLayoutFrame({
      name: opts.title || 'Card',
      x: opts.x,
      y: opts.y,
      width: opts.width,
      height: 100,
      direction: 'VERTICAL',
      spacing: opts.spacing ?? 8,
      padding: opts.padding ?? 16,
      fills: [{ color: opts.bgColor ?? '#FFFFFF' }],
      cornerRadius: opts.cornerRadius ?? 8,
      parentId: opts.parentId
    })

    let titleId: string | undefined
    let bodyId: string | undefined

    if (opts.title) {
      titleId = await this.createText({
        text: opts.title,
        fontSize: 18,
        fontWeight: 'Bold',
        fills: [{ color: '#1A1A1A' }],
        parentId: frameId
      })
    }

    if (opts.body) {
      bodyId = await this.createText({
        text: opts.body,
        fontSize: 14,
        fills: [{ color: '#666666' }],
        parentId: frameId
      })
    }

    return { frameId, titleId, bodyId }
  }

  async createButton(opts: {
    text: string
    x: number
    y: number
    variant?: 'primary' | 'secondary' | 'ghost'
    bgColor?: string
    textColor?: string
    fontSize?: number
    paddingX?: number
    paddingY?: number
    cornerRadius?: number
    parentId?: string
  }): Promise<{ frameId: string; textId: string }> {
    if (opts.bgColor) validateHexColor(opts.bgColor)
    if (opts.textColor) validateHexColor(opts.textColor)
    if (opts.parentId) validateNodeId(opts.parentId, 'parentId')

    const variants: Record<string, { bg: string; text: string }> = {
      primary: { bg: '#2563EB', text: '#FFFFFF' },
      secondary: { bg: '#E5E7EB', text: '#1F2937' },
      ghost: { bg: 'transparent', text: '#2563EB' }
    }
    const variant = variants[opts.variant ?? 'primary']

    const fills: PaintShorthand[] = opts.bgColor
      ? [{ color: opts.bgColor }]
      : variant.bg === 'transparent'
        ? []
        : [{ color: variant.bg }]

    const frameId = await this.createAutoLayoutFrame({
      name: `Button / ${opts.text}`,
      x: opts.x,
      y: opts.y,
      width: 100,
      height: 40,
      direction: 'HORIZONTAL',
      padding: {
        top: opts.paddingY ?? 8,
        right: opts.paddingX ?? 16,
        bottom: opts.paddingY ?? 8,
        left: opts.paddingX ?? 16
      },
      fills,
      cornerRadius: opts.cornerRadius ?? 6,
      parentId: opts.parentId
    })

    const textId = await this.createText({
      text: opts.text,
      fontSize: opts.fontSize ?? 14,
      fontWeight: 'Medium',
      fills: [{ color: opts.textColor ?? variant.text }],
      parentId: frameId
    })

    await this.send('SET_LAYOUT_ALIGN', {
      nodeId: frameId,
      primaryAxisAlignItems: 'CENTER',
      counterAxisAlignItems: 'CENTER',
      primaryAxisSizingMode: 'AUTO',
      counterAxisSizingMode: 'AUTO'
    })

    return { frameId, textId }
  }

  async createStack(
    direction: 'HORIZONTAL' | 'VERTICAL',
    children: Array<{ createFn: () => Promise<string> }>,
    opts?: {
      x?: number
      y?: number
      spacing?: number
      padding?: number
      name?: string
      parentId?: string
    }
  ): Promise<{ frameId: string; childIds: string[] }> {
    if (opts?.parentId) validateNodeId(opts.parentId, 'parentId')

    const frameId = await this.createAutoLayoutFrame({
      name: opts?.name ?? `Stack (${direction.toLowerCase()})`,
      x: opts?.x ?? 0,
      y: opts?.y ?? 0,
      width: 100,
      height: 100,
      direction,
      spacing: opts?.spacing ?? 8,
      padding: opts?.padding ?? 0,
      parentId: opts?.parentId
    })

    const childIds: string[] = []
    for (const child of children) {
      const childId = await child.createFn()
      await this.reparent(childId, frameId)
      childIds.push(childId)
    }

    await this.send('SET_LAYOUT_ALIGN', {
      nodeId: frameId,
      primaryAxisSizingMode: 'AUTO',
      counterAxisSizingMode: 'AUTO'
    })

    return { frameId, childIds }
  }

  // ─── Transaction Wrapper ───

  async transaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    const createdNodeIds: string[] = []
    const agent = this

    const tx: Transaction = {
      createdNodeIds,

      async createFrame(opts: CreateFrameOpts): Promise<string> {
        const id = await agent.createFrame(opts)
        createdNodeIds.push(id)
        return id
      },

      async createText(opts: CreateTextOpts): Promise<string> {
        const id = await agent.createText(opts)
        createdNodeIds.push(id)
        return id
      },

      async createRectangle(opts: CreateRectangleOpts): Promise<string> {
        const id = await agent.createRectangle(opts)
        createdNodeIds.push(id)
        return id
      },

      async createEllipse(opts: CreateEllipseOpts): Promise<string> {
        const id = await agent.createEllipse(opts)
        createdNodeIds.push(id)
        return id
      },

      async createComponent(opts: CreateComponentOpts): Promise<string> {
        const id = await agent.createComponent(opts)
        createdNodeIds.push(id)
        return id
      }
    }

    try {
      const result = await fn(tx)
      return result
    } catch (error) {
      for (let i = createdNodeIds.length - 1; i >= 0; i--) {
        try {
          await agent.deleteNode(createdNodeIds[i])
        } catch {
          // Ignore deletion errors during rollback
        }
      }
      throw error
    }
  }

  // ─── Batch ───

  async batch(commands: BatchCommand[]): Promise<BatchResult[]> {
    return this.send('BATCH', { commands })
  }
}

export default FigmaAgent
