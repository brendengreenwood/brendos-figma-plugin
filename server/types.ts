export interface PluginRequest {
  id: string
  command: string
  params: Record<string, unknown>
}

export interface PluginResponse {
  id: string
  success: boolean
  data?: unknown
  error?: string
}

export interface RelayEnvelope {
  source: 'agent' | 'plugin'
  payload: PluginRequest | PluginResponse
}

export interface HandshakeMessage {
  type: 'plugin' | 'agent'
}

export interface SerializedNode {
  id: string
  name: string
  type: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
  opacity: number
  visible: boolean
  locked: boolean
  fills?: SerializedPaint[]
  strokes?: SerializedPaint[]
  strokeWeight?: number
  strokeAlign?: string
  effects?: SerializedEffect[]
  cornerRadius?: number | number[]
  characters?: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: string
  textAlignHorizontal?: string
  textAlignVertical?: string
  componentProperties?: Record<string, unknown>
  children?: SerializedNode[]
  shapeType?: string
  connectorStart?: ConnectorEndpointSerialized
  connectorEnd?: ConnectorEndpointSerialized
  connectorLineType?: string
  code?: string
  codeLanguage?: string
  authorVisible?: boolean
  isWideWidth?: boolean
  numRows?: number
  numColumns?: number
  sectionContentsHidden?: boolean
}

export interface SerializedPaint {
  type: string
  color?: RGB
  opacity?: number
  gradientStops?: Array<{ position: number; color: RGBA }>
  gradientTransform?: number[][]
  scaleMode?: string
  imageHash?: string
}

export interface SerializedEffect {
  type: string
  visible: boolean
  radius: number
  color?: RGBA
  offset?: { x: number; y: number }
  spread?: number
  blendMode?: string
}

export interface RGB {
  r: number
  g: number
  b: number
}

export interface RGBA extends RGB {
  a: number
}

export interface CreateFrameOpts {
  name?: string
  x: number
  y: number
  width: number
  height: number
  parentId?: string
}

export interface CreateTextOpts {
  text: string
  x?: number
  y?: number
  fontSize?: number
  fontFamily?: string
  fontWeight?: string
  fills?: PaintShorthand[]
  parentId?: string
}

export interface CreateRectangleOpts {
  x: number
  y: number
  width: number
  height: number
  cornerRadius?: number
  fills?: PaintShorthand[]
  parentId?: string
}

export interface CreateEllipseOpts {
  x: number
  y: number
  width: number
  height: number
  fills?: PaintShorthand[]
  parentId?: string
}

export interface CreateComponentOpts {
  name?: string
  x: number
  y: number
  width: number
  height: number
  parentId?: string
}

export interface TextStyle {
  fontSize?: number
  fontFamily?: string
  fontWeight?: string
  fills?: PaintShorthand[]
  textAlign?: string
}

export type PaintShorthand =
  | { color: string; opacity?: number }
  | SerializedPaint

export interface BatchCommand {
  command: string
  params: Record<string, unknown>
}

export interface BatchResult {
  command: string
  success: boolean
  data?: unknown
  error?: string
}

export type ConnectorEndpointSerialized =
  | { position: { x: number; y: number } }
  | { endpointNodeId: string; magnet: string }
  | { position: { x: number; y: number }; endpointNodeId: string }

export type ShapeType =
  | 'SQUARE'
  | 'ELLIPSE'
  | 'ROUNDED_RECTANGLE'
  | 'DIAMOND'
  | 'TRIANGLE_UP'
  | 'TRIANGLE_DOWN'
  | 'PARALLELOGRAM_RIGHT'
  | 'PARALLELOGRAM_LEFT'
  | 'ENG_DATABASE'
  | 'ENG_QUEUE'
  | 'ENG_FILE'
  | 'ENG_FOLDER'
  | 'TRAPEZOID'
  | 'PREDEFINED_PROCESS'
  | 'SHIELD'
  | 'DOCUMENT_SINGLE'
  | 'DOCUMENT_MULTIPLE'
  | 'MANUAL_INPUT'
  | 'HEXAGON'
  | 'CHEVRON'
  | 'PENTAGON'
  | 'OCTAGON'
  | 'STAR'
  | 'PLUS'
  | 'ARROW_LEFT'
  | 'ARROW_RIGHT'
  | 'SUMMING_JUNCTION'
  | 'OR'
  | 'SPEECH_BUBBLE'
  | 'INTERNAL_STORAGE'

export type CodeLanguage =
  | 'TYPESCRIPT'
  | 'CPP'
  | 'RUBY'
  | 'CSS'
  | 'JAVASCRIPT'
  | 'HTML'
  | 'JSON'
  | 'GRAPHQL'
  | 'PYTHON'
  | 'GO'
  | 'SQL'
  | 'SWIFT'
  | 'KOTLIN'
  | 'RUST'
  | 'BASH'
  | 'PLAINTEXT'
  | 'DART'

export type ConnectorMagnet = 'NONE' | 'AUTO' | 'TOP' | 'LEFT' | 'BOTTOM' | 'RIGHT' | 'CENTER'

export type ConnectorStrokeCap =
  | 'NONE'
  | 'ARROW_EQUILATERAL'
  | 'ARROW_LINES'
  | 'TRIANGLE_FILLED'
  | 'DIAMOND_FILLED'
  | 'CIRCLE_FILLED'

export interface CreateStickyOpts {
  text?: string
  x?: number
  y?: number
  color?: string
  isWideWidth?: boolean
  parentId?: string
}

export interface CreateShapeWithTextOpts {
  shapeType?: ShapeType
  text?: string
  x?: number
  y?: number
  color?: string
  parentId?: string
}

export interface CreateConnectorOpts {
  startNodeId?: string
  endNodeId?: string
  startMagnet?: ConnectorMagnet
  endMagnet?: ConnectorMagnet
  startPosition?: { x: number; y: number }
  endPosition?: { x: number; y: number }
  lineType?: 'STRAIGHT' | 'ELBOWED' | 'CURVED'
  text?: string
  startStrokeCap?: ConnectorStrokeCap
  endStrokeCap?: ConnectorStrokeCap
}

export interface CreateSectionOpts {
  name?: string
  x?: number
  y?: number
  width?: number
  height?: number
}

export interface CreateTableOpts {
  rows?: number
  columns?: number
  x?: number
  y?: number
  name?: string
  cellData?: Array<{ row: number; col: number; text: string }>
}

export interface CreateCodeBlockOpts {
  code: string
  language?: CodeLanguage
  x?: number
  y?: number
}

// ─── Screenshot & Export Types ───

export interface ExportResult {
  base64: string
  width: number
  height: number
}

export interface ExportSelectionResult extends ExportResult {
  nodeCount: number
}

// ─── File Info & Snapshot Types ───

export interface FileInfo {
  fileName: string
  editorType: string
  pageCount: number
  currentPageName: string
}

export interface FileSnapshot {
  fileName: string
  timestamp: string
  editorType: string
  pageStructure: SerializedNode[]
  components: {
    sets: Array<{ id: string; name: string; variants: string[] }>
    standalone: Array<{ id: string; name: string }>
  }
  variables: Array<{
    id: string
    name: string
    modes: Array<{ modeId: string; name: string }>
    variables: Array<{ id: string; name: string; type: string }>
  }>
  styles: {
    paintStyles: any[]
    textStyles: any[]
    effectStyles: any[]
  }
}

// ─── Transaction Types ───

export interface Transaction {
  createFrame(opts: CreateFrameOpts): Promise<string>
  createText(opts: CreateTextOpts): Promise<string>
  createRectangle(opts: CreateRectangleOpts): Promise<string>
  createEllipse(opts: CreateEllipseOpts): Promise<string>
  createComponent(opts: CreateComponentOpts): Promise<string>
  createdNodeIds: string[]
}

// ─── V2: Session & Relay Types ───

export interface PluginHandshake {
  type: 'plugin'
  fileInfo?: {
    fileName: string
    editorType: string
    currentPageName?: string
  }
}

export interface AgentHandshake {
  type: 'agent'
  pluginSessionId?: string
  provider?: string
}

export interface ControlHandshake {
  type: 'control'
}

export type ClientHandshake = PluginHandshake | AgentHandshake | ControlHandshake

export interface SessionAssigned {
  type: 'session_assigned'
  sessionId: string
}

export interface SessionInfo {
  type: 'session_info'
  sessionId: string
  fileName: string
  editorType: string
  currentPageName?: string
}

export interface PluginSession {
  sessionId: string
  clientId: string
  fileName: string
  editorType: string
  currentPageName?: string
  connectedAt: string
}

export interface AgentSession {
  sessionId: string
  clientId: string
  provider: string
  pluginSessionId: string | null
  connectedAt: string
}

// ─── V2: Event System ───

export type RelayEventType =
  | 'plugin_connected'
  | 'plugin_disconnected'
  | 'agent_connected'
  | 'agent_disconnected'
  | 'agent_launched'
  | 'command_sent'
  | 'command_response'
  | 'session_scoped'
  | 'context_loaded'

export interface RelayEvent {
  type: RelayEventType
  timestamp: string
  data: Record<string, unknown>
}

// ─── V2: Control API ───

export interface ControlRequest {
  id: string
  action: 'status' | 'launch_agent' | 'subscribe_events' | 'save_context' | 'load_context'
  params?: Record<string, unknown>
}

export interface ControlResponse {
  id: string
  success: boolean
  data?: unknown
  error?: string
}

export interface RelayStatus {
  plugins: PluginSession[]
  agents: AgentSession[]
  pendingRequests: number
  eventLogSize: number
  uptime: number
}

export interface LaunchAgentParams {
  pluginSessionId: string
  provider?: string
  projectContext?: string
}

// ─── V2: Skills System ───

export interface Skill {
  name: string
  triggers: string[]
  instructions: string
  validationSteps: string[]
  filePath: string
}

// ─── V2: Command Logging ───

export interface CommandLogEntry {
  command: string
  params: Record<string, unknown>
  success: boolean
  error?: string
  durationMs: number
  timestamp: string
}

export interface AgentStats {
  connected: boolean
  sessionInfo: SessionInfo | null
  commandCount: number
  successRate: number
  avgDurationMs: number
  sessionNodeCount: number
}

// ─── V2: Verified Operation Result ───

export interface VerifyResult {
  success: boolean
  boundVariables?: Record<string, unknown>
  node?: SerializedNode
  error?: string
}
