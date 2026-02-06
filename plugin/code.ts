figma.showUI(__html__, { width: 280, height: 200, themeColors: true, position: { x: 1, y: 1 } })

interface PluginRequest {
  id: string
  command: string
  params: Record<string, any>
}

interface PluginResponse {
  id: string
  success: boolean
  data?: any
  error?: string
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace('#', '')
  const bigint = parseInt(cleaned, 16)
  return {
    r: ((bigint >> 16) & 255) / 255,
    g: ((bigint >> 8) & 255) / 255,
    b: (bigint & 255) / 255,
  }
}

function normalizePaint(input: any): SolidPaint {
  if (input.color && typeof input.color === 'string') {
    return {
      type: 'SOLID',
      color: hexToRgb(input.color),
      opacity: input.opacity ?? 1,
    }
  }
  return input as SolidPaint
}

function normalizePaints(inputs: any[]): Paint[] {
  return inputs.map(normalizePaint)
}

interface SerializedNode {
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
  fills?: any[]
  strokes?: any[]
  strokeWeight?: number
  strokeAlign?: string
  effects?: any[]
  cornerRadius?: number | number[]
  characters?: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: string
  textAlignHorizontal?: string
  textAlignVertical?: string
  componentProperties?: Record<string, any>
  children?: SerializedNode[]
  shapeType?: string
  connectorStart?: any
  connectorEnd?: any
  connectorLineType?: string
  code?: string
  codeLanguage?: string
  authorVisible?: boolean
  isWideWidth?: boolean
  numRows?: number
  numColumns?: number
  sectionContentsHidden?: boolean
  layoutMode?: string
  paddingTop?: number
  paddingRight?: number
  paddingBottom?: number
  paddingLeft?: number
  itemSpacing?: number
  primaryAxisAlignItems?: string
  counterAxisAlignItems?: string
  primaryAxisSizingMode?: string
  counterAxisSizingMode?: string
  boundVariables?: Record<string, any>
}

function serializeNode(node: SceneNode, depth: number = 1): SerializedNode {
  const result: SerializedNode = {
    id: node.id,
    name: node.name,
    type: node.type,
    x: node.x,
    y: node.y,
    width: node.width,
    height: node.height,
    rotation: 'rotation' in node ? (node as any).rotation : 0,
    opacity: 'opacity' in node ? (node as any).opacity : 1,
    visible: node.visible,
    locked: node.locked,
  }

  if ('fills' in node && node.fills !== figma.mixed) {
    result.fills = (node.fills as readonly Paint[]).map(serializePaint)
  }

  if ('strokes' in node) {
    result.strokes = (node.strokes as readonly Paint[]).map(serializePaint)
  }

  if ('strokeWeight' in node) {
    result.strokeWeight = node.strokeWeight as number
  }

  if ('strokeAlign' in node) {
    result.strokeAlign = node.strokeAlign as string
  }

  if ('effects' in node) {
    result.effects = (node.effects as readonly Effect[]).map(serializeEffect)
  }

  if ('cornerRadius' in node) {
    const cr = (node as any).cornerRadius
    if (cr === figma.mixed) {
      const rn = node as RectangleNode
      result.cornerRadius = [
        rn.topLeftRadius,
        rn.topRightRadius,
        rn.bottomRightRadius,
        rn.bottomLeftRadius,
      ]
    } else {
      result.cornerRadius = cr
    }
  }

  if (node.type === 'TEXT') {
    const textNode = node as TextNode
    result.characters = textNode.characters
    if (textNode.fontSize !== figma.mixed) result.fontSize = textNode.fontSize
    if (textNode.fontName !== figma.mixed) {
      result.fontFamily = textNode.fontName.family
      result.fontWeight = textNode.fontName.style
    }
    if (textNode.textAlignHorizontal) result.textAlignHorizontal = textNode.textAlignHorizontal
    if (textNode.textAlignVertical) result.textAlignVertical = textNode.textAlignVertical
    var tsId = textNode.textStyleId
    if (tsId && typeof tsId === 'string' && tsId !== '') {
      (result as any).textStyleId = tsId
    }
  }

  if (node.type === 'INSTANCE') {
    const inst = node as InstanceNode
    result.componentProperties = inst.componentProperties
  }

  if (node.type === 'STICKY') {
    var stickyNode = node as any
    result.authorVisible = stickyNode.authorVisible
    result.isWideWidth = stickyNode.isWideWidth
    if (stickyNode.text && stickyNode.text.characters) {
      result.characters = stickyNode.text.characters
    }
  }

  if (node.type === 'SHAPE_WITH_TEXT') {
    var shapeTextNode = node as any
    result.shapeType = shapeTextNode.shapeType
    if (shapeTextNode.text && shapeTextNode.text.characters) {
      result.characters = shapeTextNode.text.characters
    }
  }

  if (node.type === 'CONNECTOR') {
    var connNode = node as any
    result.connectorStart = connNode.connectorStart
    result.connectorEnd = connNode.connectorEnd
    result.connectorLineType = connNode.connectorLineType
    if (connNode.text && connNode.text.characters) {
      result.characters = connNode.text.characters
    }
  }

  if (node.type === 'CODE_BLOCK') {
    var codeNode = node as any
    result.code = codeNode.code
    result.codeLanguage = codeNode.codeLanguage
  }

  if (node.type === 'TABLE') {
    var tableNode = node as any
    result.numRows = tableNode.numRows
    result.numColumns = tableNode.numColumns
  }

  if (node.type === 'SECTION') {
    var sectionNode = node as any
    result.sectionContentsHidden = sectionNode.sectionContentsHidden
  }

  if ('layoutMode' in node) {
    var frame = node as FrameNode
    if (frame.layoutMode !== 'NONE') {
      result.layoutMode = frame.layoutMode
      result.paddingTop = frame.paddingTop
      result.paddingRight = frame.paddingRight
      result.paddingBottom = frame.paddingBottom
      result.paddingLeft = frame.paddingLeft
      result.itemSpacing = frame.itemSpacing
      result.primaryAxisAlignItems = frame.primaryAxisAlignItems
      result.counterAxisAlignItems = frame.counterAxisAlignItems
      result.primaryAxisSizingMode = frame.primaryAxisSizingMode
      result.counterAxisSizingMode = frame.counterAxisSizingMode
    }
  }

  if ('boundVariables' in node) {
    var bv = (node as any).boundVariables
    if (bv) {
      var serialized: Record<string, any> = {}
      var keys = Object.keys(bv)
      for (var ki = 0; ki < keys.length; ki++) {
        var val = bv[keys[ki]]
        if (val) serialized[keys[ki]] = val
      }
      if (Object.keys(serialized).length > 0) {
        result.boundVariables = serialized
      }
    }
  }

  if ('children' in node && depth > 0) {
    result.children = (node as ChildrenMixin & SceneNode).children.map((child: SceneNode) =>
      serializeNode(child, depth - 1)
    )
  }

  return result
}

function serializePaint(paint: Paint): any {
  const base: any = { type: paint.type, visible: paint.visible ?? true }
  if (paint.type === 'SOLID') {
    base.color = paint.color
    base.opacity = paint.opacity ?? 1
  }
  if ('gradientStops' in paint) {
    base.gradientStops = paint.gradientStops
    base.gradientTransform = paint.gradientTransform
  }
  if ('scaleMode' in paint) {
    base.scaleMode = (paint as any).scaleMode
    base.imageHash = (paint as any).imageHash
  }
  return base
}

function serializeEffect(effect: Effect): any {
  const base: any = { type: effect.type, visible: effect.visible }
  if ('radius' in effect) base.radius = effect.radius
  if ('color' in effect) base.color = effect.color
  if ('offset' in effect) base.offset = effect.offset
  if ('spread' in effect) base.spread = effect.spread
  if ('blendMode' in effect) base.blendMode = effect.blendMode
  return base
}

function getNodeById(nodeId: string): SceneNode {
  const node = figma.getNodeById(nodeId)
  if (!node) throw new Error(`Node not found: ${nodeId}`)
  if (node.type === 'DOCUMENT' || node.type === 'PAGE') {
    throw new Error(`Cannot operate on ${node.type} nodes directly`)
  }
  return node as SceneNode
}

function getParent(parentId?: string): BaseNode & ChildrenMixin {
  if (parentId) {
    const parent = figma.getNodeById(parentId)
    if (!parent) throw new Error(`Parent node not found: ${parentId}`)
    if (!('children' in parent)) throw new Error(`Node ${parentId} cannot have children`)
    return parent as BaseNode & ChildrenMixin
  }
  return figma.currentPage
}

async function loadFont(family: string = 'Inter', style: string = 'Regular'): Promise<void> {
  await figma.loadFontAsync({ family, style })
}

function fontStyleFromWeight(weight?: string): string {
  if (!weight) return 'Regular'
  const map: Record<string, string> = {
    thin: 'Thin',
    extralight: 'Extra Light',
    light: 'Light',
    regular: 'Regular',
    medium: 'Medium',
    semibold: 'Semi Bold',
    bold: 'Bold',
    extrabold: 'Extra Bold',
    black: 'Black',
  }
  return map[weight.toLowerCase()] || weight
}

// ─── Command Handlers ───

async function handleGetSelection(): Promise<SerializedNode[]> {
  return figma.currentPage.selection.map((n) => serializeNode(n, 2))
}

async function handleGetNode(params: { nodeId: string; depth?: number }): Promise<SerializedNode> {
  const node = getNodeById(params.nodeId)
  return serializeNode(node, params.depth ?? 3)
}

async function handleGetPage(params: { depth?: number }): Promise<SerializedNode[]> {
  const depth = params.depth ?? 1
  return figma.currentPage.children.map((n) => serializeNode(n, depth))
}

async function handleGetStyles(): Promise<any> {
  const paintStyles = figma.getLocalPaintStyles().map((s) => ({
    id: s.id,
    name: s.name,
    paints: s.paints.map(serializePaint),
  }))
  const textStyles = figma.getLocalTextStyles().map((s) => ({
    id: s.id,
    name: s.name,
    fontSize: s.fontSize,
    fontName: s.fontName,
    lineHeight: s.lineHeight,
    letterSpacing: s.letterSpacing,
    textDecoration: s.textDecoration,
    textCase: s.textCase,
  }))
  const effectStyles = figma.getLocalEffectStyles().map((s) => ({
    id: s.id,
    name: s.name,
    effects: s.effects.map(serializeEffect),
  }))
  return { paintStyles, textStyles, effectStyles }
}

async function handleGetVariables(): Promise<any> {
  const collections = figma.variables.getLocalVariableCollections()
  return collections.map((c) => ({
    id: c.id,
    name: c.name,
    modes: c.modes,
    variables: c.variableIds.map((vid) => {
      const v = figma.variables.getVariableById(vid)
      if (!v) return null
      return {
        id: v.id,
        name: v.name,
        resolvedType: v.resolvedType,
        valuesByMode: v.valuesByMode,
      }
    }).filter(Boolean),
  }))
}

async function handleFindNodes(params: { name?: string; type?: string }): Promise<SerializedNode[]> {
  const page = figma.currentPage
  let results: SceneNode[] = []

  if (params.type) {
    const upperType = params.type!.toUpperCase()
    results = page.findAll((n) => n.type === upperType)
  } else {
    results = page.findAll(() => true)
  }

  if (params.name) {
    const pattern = params.name.replace(/\*/g, '.*')
    const regex = new RegExp(`^${pattern}$`, 'i')
    results = results.filter((n) => regex.test(n.name))
  }

  return results.map((n) => serializeNode(n, 0))
}

async function handleExportNode(params: {
  nodeId: string
  format?: 'PNG' | 'SVG' | 'JPG' | 'PDF'
  scale?: number
}): Promise<string> {
  const node = getNodeById(params.nodeId)
  if (!('exportAsync' in node)) throw new Error('Node does not support export')
  const format = params.format ?? 'PNG'
  const settings: ExportSettings =
    format === 'SVG'
      ? { format: 'SVG' }
      : format === 'PDF'
        ? { format: 'PDF' }
        : { format: format as 'PNG' | 'JPG', constraint: { type: 'SCALE', value: params.scale ?? 1 } }

  const bytes = await (node as ExportMixin).exportAsync(settings)
  return figma.base64Encode(bytes)
}

async function handleCreateFrame(params: {
  name?: string
  x: number
  y: number
  width: number
  height: number
  parentId?: string
}): Promise<string> {
  const frame = figma.createFrame()
  frame.name = params.name ?? 'Frame'
  frame.x = params.x
  frame.y = params.y
  frame.resize(params.width, params.height)

  const parent = getParent(params.parentId)
  parent.appendChild(frame)

  return frame.id
}

async function handleCreateText(params: {
  text: string
  x?: number
  y?: number
  fontSize?: number
  fontFamily?: string
  fontWeight?: string
  fills?: any[]
  parentId?: string
}): Promise<string> {
  const family = params.fontFamily ?? 'Inter'
  const style = fontStyleFromWeight(params.fontWeight)
  await loadFont(family, style)

  const textNode = figma.createText()
  textNode.fontName = { family, style }
  textNode.characters = params.text
  textNode.x = params.x ?? 0
  textNode.y = params.y ?? 0
  if (params.fontSize) textNode.fontSize = params.fontSize
  if (params.fills) textNode.fills = normalizePaints(params.fills)

  const parent = getParent(params.parentId)
  parent.appendChild(textNode)

  return textNode.id
}

async function handleCreateRectangle(params: {
  x: number
  y: number
  width: number
  height: number
  cornerRadius?: number
  fills?: any[]
  parentId?: string
}): Promise<string> {
  const rect = figma.createRectangle()
  rect.x = params.x
  rect.y = params.y
  rect.resize(params.width, params.height)
  if (params.cornerRadius !== undefined) rect.cornerRadius = params.cornerRadius
  if (params.fills) rect.fills = normalizePaints(params.fills)

  const parent = getParent(params.parentId)
  parent.appendChild(rect)

  return rect.id
}

async function handleCreateEllipse(params: {
  x: number
  y: number
  width: number
  height: number
  fills?: any[]
  parentId?: string
}): Promise<string> {
  const ellipse = figma.createEllipse()
  ellipse.x = params.x
  ellipse.y = params.y
  ellipse.resize(params.width, params.height)
  if (params.fills) ellipse.fills = normalizePaints(params.fills)

  const parent = getParent(params.parentId)
  parent.appendChild(ellipse)

  return ellipse.id
}

async function handleCreateComponent(params: {
  name?: string
  x: number
  y: number
  width: number
  height: number
  parentId?: string
}): Promise<string> {
  const component = figma.createComponent()
  component.name = params.name ?? 'Component'
  component.x = params.x
  component.y = params.y
  component.resize(params.width, params.height)

  const parent = getParent(params.parentId)
  parent.appendChild(component)

  return component.id
}

async function handleCreateInstance(params: {
  componentId: string
  x: number
  y: number
  parentId?: string
}): Promise<string> {
  const component = figma.getNodeById(params.componentId)
  if (!component || component.type !== 'COMPONENT') {
    throw new Error(`Component not found: ${params.componentId}`)
  }
  const instance = (component as ComponentNode).createInstance()
  instance.x = params.x
  instance.y = params.y

  if (params.parentId) {
    const parent = getParent(params.parentId)
    parent.appendChild(instance)
  }

  return instance.id
}

async function handleGroupNodes(params: {
  nodeIds: string[]
  name?: string
}): Promise<string> {
  const nodes = params.nodeIds.map(getNodeById)
  if (nodes.length === 0) throw new Error('No nodes provided')

  const parent = nodes[0].parent
  if (!parent || !('children' in parent)) throw new Error('Cannot group nodes without a valid parent')

  const group = figma.group(nodes, parent as BaseNode & ChildrenMixin)
  if (params.name) group.name = params.name

  return group.id
}

async function handleCreateAutoLayout(params: {
  nodeId: string
  direction: 'HORIZONTAL' | 'VERTICAL'
  spacing?: number
  padding?: number | { top?: number; right?: number; bottom?: number; left?: number }
}): Promise<void> {
  const node = getNodeById(params.nodeId)
  if (node.type !== 'FRAME' && node.type !== 'COMPONENT') {
    throw new Error('Auto-layout can only be applied to frames or components')
  }
  const frame = node as FrameNode
  frame.layoutMode = params.direction
  if (params.spacing !== undefined) frame.itemSpacing = params.spacing

  if (params.padding !== undefined) {
    if (typeof params.padding === 'number') {
      frame.paddingTop = params.padding
      frame.paddingRight = params.padding
      frame.paddingBottom = params.padding
      frame.paddingLeft = params.padding
    } else {
      if (params.padding.top !== undefined) frame.paddingTop = params.padding.top
      if (params.padding.right !== undefined) frame.paddingRight = params.padding.right
      if (params.padding.bottom !== undefined) frame.paddingBottom = params.padding.bottom
      if (params.padding.left !== undefined) frame.paddingLeft = params.padding.left
    }
  }
}

async function handleSetProperty(params: {
  nodeId: string
  property: string
  value: any
}): Promise<void> {
  const node = getNodeById(params.nodeId) as any
  const prop = params.property

  if (prop === 'width' || prop === 'height') {
    const w = prop === 'width' ? params.value : node.width
    const h = prop === 'height' ? params.value : node.height
    node.resize(w, h)
    return
  }

  if (prop === 'textAutoResize' && node.type === 'TEXT') {
    if (node.fontName !== figma.mixed) {
      await figma.loadFontAsync(node.fontName)
    }
    node.textAutoResize = params.value
    return
  }

  if (!(prop in node)) {
    throw new Error(`Property "${prop}" does not exist on node type ${node.type}`)
  }
  node[prop] = params.value
}

async function handleSetFills(params: { nodeId: string; fills: any[] }): Promise<void> {
  const node = getNodeById(params.nodeId) as any
  if (!('fills' in node)) throw new Error('Node does not support fills')
  node.fills = normalizePaints(params.fills)
}

async function handleSetStrokes(params: {
  nodeId: string
  strokes: any[]
  strokeWeight?: number
  strokeAlign?: 'INSIDE' | 'OUTSIDE' | 'CENTER'
}): Promise<void> {
  const node = getNodeById(params.nodeId) as any
  if (!('strokes' in node)) throw new Error('Node does not support strokes')
  node.strokes = normalizePaints(params.strokes)
  if (params.strokeWeight !== undefined) node.strokeWeight = params.strokeWeight
  if (params.strokeAlign !== undefined) node.strokeAlign = params.strokeAlign
}

async function handleSetEffects(params: { nodeId: string; effects: any[] }): Promise<void> {
  const node = getNodeById(params.nodeId) as any
  if (!('effects' in node)) throw new Error('Node does not support effects')
  node.effects = params.effects.map((e: any) => ({
    type: e.type,
    visible: e.visible ?? true,
    radius: e.radius ?? 0,
    color: e.color ?? { r: 0, g: 0, b: 0, a: 0.25 },
    offset: e.offset ?? { x: 0, y: 0 },
    spread: e.spread ?? 0,
    blendMode: e.blendMode ?? 'NORMAL',
  }))
}

async function handleSetText(params: {
  nodeId: string
  text: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: string
  fills?: any[]
  textAlign?: string
}): Promise<void> {
  const node = getNodeById(params.nodeId)
  if (node.type !== 'TEXT') throw new Error('Node is not a text node')
  const textNode = node as TextNode

  const family = params.fontFamily ?? (textNode.fontName !== figma.mixed ? textNode.fontName.family : 'Inter')
  const style = fontStyleFromWeight(params.fontWeight) ??
    (textNode.fontName !== figma.mixed ? textNode.fontName.style : 'Regular')

  await loadFont(family, style)
  textNode.fontName = { family, style }
  textNode.characters = params.text

  if (params.fontSize) textNode.fontSize = params.fontSize
  if (params.fills) textNode.fills = normalizePaints(params.fills)
  if (params.textAlign) {
    textNode.textAlignHorizontal = params.textAlign.toUpperCase() as TextNode['textAlignHorizontal']
  }
}

async function handleResize(params: { nodeId: string; width: number; height: number }): Promise<void> {
  var node = getNodeById(params.nodeId)
  if ('resize' in node) {
    ;(node as any).resize(params.width, params.height)
  } else if ('resizeWithoutConstraints' in node) {
    ;(node as any).resizeWithoutConstraints(params.width, params.height)
  } else {
    throw new Error('Node does not support resize')
  }
}

async function handleMove(params: { nodeId: string; x: number; y: number }): Promise<void> {
  const node = getNodeById(params.nodeId)
  node.x = params.x
  node.y = params.y
}

async function handleReparent(params: {
  nodeId: string
  newParentId: string
  index?: number
}): Promise<void> {
  const node = getNodeById(params.nodeId)
  const newParent = getParent(params.newParentId)
  if (params.index !== undefined) {
    newParent.insertChild(params.index, node)
  } else {
    newParent.appendChild(node)
  }
}

async function handleSetConstraints(params: {
  nodeId: string
  horizontal: ConstraintType
  vertical: ConstraintType
}): Promise<void> {
  const node = getNodeById(params.nodeId) as any
  if (!('constraints' in node)) throw new Error('Node does not support constraints')
  node.constraints = { horizontal: params.horizontal, vertical: params.vertical }
}

async function handleSetCornerRadius(params: {
  nodeId: string
  radius: number | [number, number, number, number]
}): Promise<void> {
  const node = getNodeById(params.nodeId) as any
  if (!('cornerRadius' in node)) throw new Error('Node does not support corner radius')

  if (Array.isArray(params.radius)) {
    node.topLeftRadius = params.radius[0]
    node.topRightRadius = params.radius[1]
    node.bottomRightRadius = params.radius[2]
    node.bottomLeftRadius = params.radius[3]
  } else {
    node.cornerRadius = params.radius
  }
}

async function handleDeleteNode(params: { nodeId: string }): Promise<void> {
  const node = getNodeById(params.nodeId)
  node.remove()
}

async function handleDuplicateNode(params: { nodeId: string }): Promise<string> {
  const node = getNodeById(params.nodeId)
  const clone = node.clone()
  return clone.id
}

async function handleSetSelection(params: { nodeIds: string[] }): Promise<void> {
  const nodes = params.nodeIds.map(getNodeById)
  figma.currentPage.selection = nodes
}

async function handleZoomTo(params: { nodeIds: string[] }): Promise<void> {
  const nodes = params.nodeIds.map(getNodeById)
  figma.viewport.scrollAndZoomIntoView(nodes)
}

async function handleNotify(params: { message: string }): Promise<void> {
  figma.notify(params.message)
}

async function handleCreateVariableCollection(params: {
  name?: string
  existingCollectionId?: string
  modes?: string[]
  variables: Array<{
    name: string
    type: 'COLOR' | 'FLOAT' | 'STRING' | 'BOOLEAN'
    value: any
  }>
}): Promise<any> {
  var collection: VariableCollection

  if (params.existingCollectionId) {
    var existing = figma.variables.getVariableCollectionById(params.existingCollectionId)
    if (!existing) throw new Error('Collection not found: ' + params.existingCollectionId)
    collection = existing
  } else {
    if (!params.name) throw new Error('Either name or existingCollectionId required')
    collection = figma.variables.createVariableCollection(params.name)
  }

  const defaultModeId = collection.modes[0].modeId

  if (params.modes && params.modes.length > 0 && !params.existingCollectionId) {
    collection.renameMode(defaultModeId, params.modes[0])
    for (let i = 1; i < params.modes.length; i++) {
      collection.addMode(params.modes[i])
    }
  }

  const created: Array<{ id: string; name: string; resolvedType: string }> = []

  for (const v of params.variables) {
    const variable = figma.variables.createVariable(v.name, collection, v.type)

    let resolvedValue = v.value
    if (v.type === 'COLOR' && typeof v.value === 'string') {
      const rgb = hexToRgb(v.value)
      resolvedValue = { r: rgb.r, g: rgb.g, b: rgb.b, a: 1 }
    }

    variable.setValueForMode(defaultModeId, resolvedValue)
    created.push({ id: variable.id, name: variable.name, resolvedType: variable.resolvedType })
  }

  return {
    collectionId: collection.id,
    collectionName: collection.name,
    modeId: defaultModeId,
    variables: created,
  }
}

async function handleBindVariable(params: {
  nodeId: string
  field: string
  variableId: string
}): Promise<void> {
  const node = getNodeById(params.nodeId) as any
  const variable = figma.variables.getVariableById(params.variableId)
  if (!variable) throw new Error(`Variable not found: ${params.variableId}`)

  const field = params.field

  if (field === 'fill' || field === 'fills') {
    const fillsCopy = JSON.parse(JSON.stringify(node.fills))
    fillsCopy[0] = figma.variables.setBoundVariableForPaint(fillsCopy[0], 'color', variable)
    node.fills = fillsCopy
    return
  }

  if (field === 'stroke' || field === 'strokes') {
    const strokesCopy = JSON.parse(JSON.stringify(node.strokes))
    strokesCopy[0] = figma.variables.setBoundVariableForPaint(strokesCopy[0], 'color', variable)
    node.strokes = strokesCopy
    return
  }

  node.setBoundVariable(field, variable)
}

async function handleFindVariables(params: {
  collectionName?: string
  variableName?: string
}): Promise<any[]> {
  const collections = figma.variables.getLocalVariableCollections()
  const results: any[] = []

  for (const c of collections) {
    if (params.collectionName && !c.name.includes(params.collectionName)) continue

    for (const vid of c.variableIds) {
      const v = figma.variables.getVariableById(vid)
      if (!v) continue
      if (params.variableName && !v.name.includes(params.variableName)) continue

      results.push({
        id: v.id,
        name: v.name,
        collection: c.name,
        collectionId: c.id,
        resolvedType: v.resolvedType,
        valuesByMode: v.valuesByMode,
      })
    }
  }
  return results
}

async function handleCombineAsVariants(params: {
  componentIds: string[]
  name?: string
}): Promise<string> {
  const components: ComponentNode[] = params.componentIds.map((id) => {
    const node = figma.getNodeById(id)
    if (!node || node.type !== 'COMPONENT') {
      throw new Error(`Node ${id} is not a component`)
    }
    return node as ComponentNode
  })

  if (components.length < 2) throw new Error('Need at least 2 components to combine as variants')

  const parent = components[0].parent
  if (!parent || !('children' in parent)) throw new Error('Components must have a valid parent')

  const componentSet = figma.combineAsVariants(components, parent as BaseNode & ChildrenMixin)
  if (params.name) componentSet.name = params.name

  return componentSet.id
}

async function handleSetLayoutAlign(params: {
  nodeId: string
  primaryAxisAlignItems?: 'MIN' | 'CENTER' | 'MAX' | 'SPACE_BETWEEN'
  counterAxisAlignItems?: 'MIN' | 'CENTER' | 'MAX'
  primaryAxisSizingMode?: 'FIXED' | 'AUTO'
  counterAxisSizingMode?: 'FIXED' | 'AUTO'
  layoutAlign?: 'STRETCH' | 'INHERIT'
  layoutGrow?: number
}): Promise<void> {
  const node = getNodeById(params.nodeId) as any
  if (params.primaryAxisAlignItems) node.primaryAxisAlignItems = params.primaryAxisAlignItems
  if (params.counterAxisAlignItems) node.counterAxisAlignItems = params.counterAxisAlignItems
  if (params.primaryAxisSizingMode) node.primaryAxisSizingMode = params.primaryAxisSizingMode
  if (params.counterAxisSizingMode) node.counterAxisSizingMode = params.counterAxisSizingMode
  if (params.layoutAlign) node.layoutAlign = params.layoutAlign
  if (params.layoutGrow !== undefined) node.layoutGrow = params.layoutGrow
}

async function handleSetOpacity(params: { nodeId: string; opacity: number }): Promise<void> {
  const node = getNodeById(params.nodeId) as any
  node.opacity = params.opacity
}

async function handleAuditClippedText(params: { fix?: boolean }): Promise<any> {
  const dryRun = !params.fix
  const results: Array<{ componentId: string; componentName: string; frameId: string; frameName: string; page: string; fixed: boolean }> = []

  for (const page of figma.root.children) {
    var allComponents: ComponentNode[]
    try {
      allComponents = page.findAll(function(n) { return n.type === 'COMPONENT' }) as ComponentNode[]
    } catch (e) {
      continue
    }

    for (var ci = 0; ci < allComponents.length; ci++) {
      var comp = allComponents[ci]
      var frames: SceneNode[]
      try {
        frames = comp.findAll(function(n) { return n.type === 'FRAME' })
      } catch (e) {
        continue
      }

      for (var fi = 0; fi < frames.length; fi++) {
        var f = frames[fi] as FrameNode
        if (!f.clipsContent) continue

        var texts: SceneNode[]
        try {
          texts = f.findAll(function(n) { return n.type === 'TEXT' })
        } catch (e) {
          continue
        }

        var hasOverflow = false
        for (var ti = 0; ti < texts.length; ti++) {
          if (texts[ti].width > f.width * 1.2 || texts[ti].height > f.height * 1.2) {
            hasOverflow = true
            break
          }
        }
        if (!hasOverflow) continue

        var entry = {
          componentId: comp.id,
          componentName: comp.name,
          frameId: f.id,
          frameName: f.name,
          page: page.name,
          fixed: false,
        }

        if (!dryRun) {
          f.clipsContent = false
          entry.fixed = true
        }

        results.push(entry)
      }
    }
  }

  return { mode: dryRun ? 'DRY_RUN' : 'APPLIED', count: results.length, items: results }
}

async function handleBatch(params: { commands: Array<{ command: string; params: Record<string, any> }> }): Promise<any[]> {
  const results: any[] = []
  for (const cmd of params.commands) {
    try {
      const data = await executeCommand(cmd.command, cmd.params)
      results.push({ command: cmd.command, success: true, data })
    } catch (err: any) {
      results.push({ command: cmd.command, success: false, error: err.message })
    }
  }
  return results
}

// ─── FigJam Handlers ───

async function handleGetEditorType(): Promise<{ editorType: string }> {
  return { editorType: figma.editorType }
}

async function handleCreateSticky(params: {
  text?: string
  x?: number
  y?: number
  color?: string
  isWideWidth?: boolean
  parentId?: string
}): Promise<string> {
  var sticky = figma.createSticky()
  if (params.x !== undefined) sticky.x = params.x
  if (params.y !== undefined) sticky.y = params.y
  if (params.isWideWidth !== undefined) (sticky as any).isWideWidth = params.isWideWidth

  if (params.color) {
    sticky.fills = [{ type: 'SOLID', color: hexToRgb(params.color) }]
  }

  if (params.text) {
    await figma.loadFontAsync(sticky.text.fontName as FontName)
    sticky.text.characters = params.text
  }

  if (params.parentId) {
    var parent = getParent(params.parentId)
    parent.appendChild(sticky)
  }

  return sticky.id
}

async function handleCreateShapeWithText(params: {
  shapeType?: string
  text?: string
  x?: number
  y?: number
  color?: string
  parentId?: string
}): Promise<string> {
  var shape = figma.createShapeWithText()

  if (params.shapeType) {
    shape.shapeType = params.shapeType as any
  }

  if (params.x !== undefined) shape.x = params.x
  if (params.y !== undefined) shape.y = params.y

  if (params.color) {
    shape.fills = [{ type: 'SOLID', color: hexToRgb(params.color) }]
  }

  if (params.text) {
    await figma.loadFontAsync(shape.text.fontName as FontName)
    shape.text.characters = params.text
  }

  if (params.parentId) {
    var parent = getParent(params.parentId)
    parent.appendChild(shape)
  }

  return shape.id
}

async function handleCreateConnector(params: {
  startNodeId?: string
  endNodeId?: string
  startMagnet?: string
  endMagnet?: string
  startPosition?: { x: number; y: number }
  endPosition?: { x: number; y: number }
  lineType?: string
  text?: string
  startStrokeCap?: string
  endStrokeCap?: string
}): Promise<string> {
  var connector = figma.createConnector()

  if (params.startNodeId) {
    connector.connectorStart = {
      endpointNodeId: params.startNodeId,
      magnet: (params.startMagnet || 'AUTO') as any,
    }
  } else if (params.startPosition) {
    connector.connectorStart = { position: params.startPosition } as any
  }

  if (params.endNodeId) {
    connector.connectorEnd = {
      endpointNodeId: params.endNodeId,
      magnet: (params.endMagnet || 'AUTO') as any,
    }
  } else if (params.endPosition) {
    connector.connectorEnd = { position: params.endPosition } as any
  }

  if (params.lineType) connector.connectorLineType = params.lineType as any
  connector.connectorStartStrokeCap = (params.startStrokeCap || 'NONE') as any
  connector.connectorEndStrokeCap = (params.endStrokeCap || 'ARROW_EQUILATERAL') as any

  if (params.text) {
    await figma.loadFontAsync(connector.text.fontName as FontName)
    connector.text.characters = params.text
  }

  return connector.id
}

async function handleCreateSection(params: {
  name?: string
  x?: number
  y?: number
  width?: number
  height?: number
}): Promise<string> {
  var section = figma.createSection()
  if (params.name) section.name = params.name
  if (params.x !== undefined) section.x = params.x
  if (params.y !== undefined) section.y = params.y
  if (params.width !== undefined && params.height !== undefined) {
    section.resizeWithoutConstraints(params.width, params.height)
  }
  return section.id
}

async function handleCreateTable(params: {
  rows?: number
  columns?: number
  x?: number
  y?: number
  name?: string
  cellData?: Array<{ row: number; col: number; text: string }>
}): Promise<string> {
  var numRows = params.rows || 2
  var numCols = params.columns || 3
  var table = figma.createTable(numRows, numCols)

  if (params.name) table.name = params.name
  if (params.x !== undefined) table.x = params.x
  if (params.y !== undefined) table.y = params.y

  if (params.cellData && params.cellData.length > 0) {
    var cell = table.cellAt(0, 0)
    await figma.loadFontAsync(cell.text.fontName as FontName)

    for (var i = 0; i < params.cellData.length; i++) {
      var d = params.cellData[i]
      if (d.row < numRows && d.col < numCols) {
        table.cellAt(d.row, d.col).text.characters = d.text
      }
    }
  }

  return table.id
}

async function handleCreateCodeBlock(params: {
  code: string
  language?: string
  x?: number
  y?: number
}): Promise<string> {
  var block = figma.createCodeBlock()
  await figma.loadFontAsync({ family: 'Source Code Pro', style: 'Medium' })
  block.code = params.code
  if (params.language) block.codeLanguage = params.language as any
  if (params.x !== undefined) block.x = params.x
  if (params.y !== undefined) block.y = params.y
  return block.id
}

async function handleSetFigjamText(params: {
  nodeId: string
  text: string
  row?: number
  col?: number
}): Promise<void> {
  var node = getNodeById(params.nodeId) as any

  var textSublayer: any = null

  if (node.type === 'TABLE') {
    if (params.row === undefined || params.col === undefined) {
      throw new Error('row and col are required for TABLE nodes')
    }
    textSublayer = node.cellAt(params.row, params.col).text
  } else if ('text' in node && node.text && 'characters' in node.text) {
    textSublayer = node.text
  } else {
    throw new Error('Node ' + node.id + ' (type ' + node.type + ') does not have a text sublayer')
  }

  await figma.loadFontAsync(textSublayer.fontName as FontName)
  textSublayer.characters = params.text
}

// ─── SVG Import Handler ───

async function handleImportSvg(params: {
  svgContent: string
  name?: string
  asComponent?: boolean
  parentId?: string
  x?: number
  y?: number
  size?: number
}): Promise<string> {
  var svgFrame = figma.createNodeFromSvg(params.svgContent)

  var size = params.size || 24
  if (svgFrame.width !== size || svgFrame.height !== size) {
    svgFrame.resize(size, size)
  }

  var resultNode: SceneNode = svgFrame

  if (params.asComponent) {
    var component = figma.createComponent()
    component.name = params.name || 'Icon'
    component.resize(size, size)

    var children = []
    for (var i = 0; i < svgFrame.children.length; i++) {
      children.push(svgFrame.children[i])
    }
    for (var i = 0; i < children.length; i++) {
      component.appendChild(children[i])
    }

    svgFrame.remove()
    resultNode = component
  } else if (params.name) {
    svgFrame.name = params.name
  }

  if (params.parentId) {
    var parent = getParent(params.parentId)
    parent.appendChild(resultNode)
  }

  if (params.x !== undefined) resultNode.x = params.x
  if (params.y !== undefined) resultNode.y = params.y

  return resultNode.id
}

// ─── Screenshot Handlers ───

async function handleExportViewport(params: {
  format?: 'PNG' | 'JPG'
  scale?: number
}): Promise<{ base64: string; width: number; height: number }> {
  var bounds = figma.viewport.bounds
  var slice = figma.createSlice()
  slice.x = bounds.x
  slice.y = bounds.y
  slice.resize(bounds.width, bounds.height)

  var format = params.format || 'PNG'
  var scale = params.scale || 1
  var settings: ExportSettings = {
    format: format as 'PNG' | 'JPG',
    constraint: { type: 'SCALE', value: scale }
  }

  var bytes = await slice.exportAsync(settings)
  var base64 = figma.base64Encode(bytes)
  slice.remove()

  return {
    base64: base64,
    width: Math.round(bounds.width * scale),
    height: Math.round(bounds.height * scale)
  }
}

async function handleExportSelection(params: {
  format?: 'PNG' | 'JPG'
  scale?: number
  padding?: number
}): Promise<{ base64: string; width: number; height: number; nodeCount: number }> {
  var selection = figma.currentPage.selection
  if (selection.length === 0) throw new Error('No nodes selected')

  var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (var i = 0; i < selection.length; i++) {
    var node = selection[i]
    if (node.x < minX) minX = node.x
    if (node.y < minY) minY = node.y
    if (node.x + node.width > maxX) maxX = node.x + node.width
    if (node.y + node.height > maxY) maxY = node.y + node.height
  }

  var padding = params.padding || 0
  var slice = figma.createSlice()
  slice.x = minX - padding
  slice.y = minY - padding
  slice.resize(maxX - minX + (padding * 2), maxY - minY + (padding * 2))

  var format = params.format || 'PNG'
  var scale = params.scale || 1
  var settings: ExportSettings = {
    format: format as 'PNG' | 'JPG',
    constraint: { type: 'SCALE', value: scale }
  }

  var bytes = await slice.exportAsync(settings)
  var base64 = figma.base64Encode(bytes)
  slice.remove()

  return {
    base64: base64,
    width: Math.round((maxX - minX + padding * 2) * scale),
    height: Math.round((maxY - minY + padding * 2) * scale),
    nodeCount: selection.length
  }
}

async function handleExportRegion(params: {
  x: number
  y: number
  width: number
  height: number
  format?: 'PNG' | 'JPG'
  scale?: number
}): Promise<{ base64: string; width: number; height: number }> {
  var slice = figma.createSlice()
  slice.x = params.x
  slice.y = params.y
  slice.resize(params.width, params.height)

  var format = params.format || 'PNG'
  var scale = params.scale || 1
  var settings: ExportSettings = {
    format: format as 'PNG' | 'JPG',
    constraint: { type: 'SCALE', value: scale }
  }

  var bytes = await slice.exportAsync(settings)
  var base64 = figma.base64Encode(bytes)
  slice.remove()

  return {
    base64: base64,
    width: Math.round(params.width * scale),
    height: Math.round(params.height * scale)
  }
}

async function handleGetFileInfo(): Promise<{
  fileName: string
  editorType: string
  pageCount: number
  currentPageName: string
}> {
  return {
    fileName: figma.root.name,
    editorType: figma.editorType,
    pageCount: figma.root.children.length,
    currentPageName: figma.currentPage.name
  }
}

// ─── Library & Instance Handlers ───

async function handleCreateTextStyle(params: {
  name: string
  fontFamily: string
  fontWeight: string
  fontSize: number
  lineHeight: number
  letterSpacing?: number
}): Promise<string> {
  await figma.loadFontAsync({ family: params.fontFamily, style: params.fontWeight })
  var style = figma.createTextStyle()
  style.name = params.name
  style.fontName = { family: params.fontFamily, style: params.fontWeight }
  style.fontSize = params.fontSize
  style.lineHeight = { value: params.lineHeight, unit: 'PIXELS' }
  if (params.letterSpacing !== undefined) {
    style.letterSpacing = { value: params.letterSpacing, unit: 'PIXELS' }
  }
  return style.id
}

async function handleApplyTextStyle(params: {
  nodeId: string
  styleId: string
}): Promise<void> {
  var node = getNodeById(params.nodeId)
  if (node.type !== 'TEXT') {
    throw new Error('Node ' + params.nodeId + ' is not a TEXT node (type: ' + node.type + ')')
  }
  var style = figma.getStyleById(params.styleId)
  if (!style || style.type !== 'TEXT') {
    throw new Error('Text style not found: ' + params.styleId)
  }
  var textStyle = style as TextStyle
  await figma.loadFontAsync(textStyle.fontName)
  ;(node as TextNode).textStyleId = textStyle.id
}

async function handleImportComponentByKey(params: {
  key: string
  x?: number
  y?: number
  parentId?: string
}): Promise<string> {
  var component = await figma.importComponentByKeyAsync(params.key)
  var instance = component.createInstance()
  if (params.x !== undefined) instance.x = params.x
  if (params.y !== undefined) instance.y = params.y
  if (params.parentId) {
    var parent = getParent(params.parentId)
    parent.appendChild(instance)
  }
  return instance.id
}

async function handleSwapInstance(params: {
  instanceId: string
  componentKey: string
}): Promise<void> {
  var node = getNodeById(params.instanceId)
  if (node.type !== 'INSTANCE') {
    throw new Error('Node ' + params.instanceId + ' is not an instance (type: ' + node.type + ')')
  }
  var component = await figma.importComponentByKeyAsync(params.componentKey)
  ;(node as InstanceNode).swapComponent(component)
}

async function handleGetComponentKeys(params: {
  name?: string
}): Promise<Array<{ id: string; name: string; key: string }>> {
  var results: Array<{ id: string; name: string; key: string }> = []
  var page = figma.currentPage
  function walk(node: SceneNode): void {
    if (node.type === 'COMPONENT') {
      var comp = node as ComponentNode
      if (!params.name || comp.name.toLowerCase().indexOf(params.name.toLowerCase()) !== -1) {
        results.push({ id: comp.id, name: comp.name, key: comp.key })
      }
    }
    if ('children' in node) {
      for (var i = 0; i < (node as any).children.length; i++) {
        walk((node as any).children[i])
      }
    }
  }
  for (var i = 0; i < page.children.length; i++) {
    walk(page.children[i])
  }
  return results
}

// ─── Command Router ───

var FIGMA_ONLY_COMMANDS: Record<string, boolean> = {
  'CREATE_COMPONENT': true,
  'CREATE_INSTANCE': true,
  'COMBINE_AS_VARIANTS': true,
  'GET_STYLES': true,
  'GET_VARIABLES': true,
  'CREATE_VARIABLE_COLLECTION': true,
  'BIND_VARIABLE': true,
  'FIND_VARIABLES': true,
  'SET_CONSTRAINTS': true,
  'CREATE_AUTO_LAYOUT': true,
  'SET_LAYOUT_ALIGN': true,
  'AUDIT_CLIPPED_TEXT': true,
  'IMPORT_SVG': true,
  'CREATE_TEXT_STYLE': true,
  'APPLY_TEXT_STYLE': true,
  'IMPORT_COMPONENT_BY_KEY': true,
  'SWAP_INSTANCE': true,
  'GET_COMPONENT_KEYS': true,
}

async function executeCommand(command: string, params: Record<string, any>): Promise<any> {
  if (figma.editorType === 'figjam' && FIGMA_ONLY_COMMANDS[command]) {
    throw new Error('Command "' + command + '" is not available in FigJam. This command only works in Figma design files.')
  }

  switch (command) {
    case 'GET_SELECTION': return handleGetSelection()
    case 'GET_NODE': return handleGetNode(params as any)
    case 'GET_PAGE': return handleGetPage(params as any)
    case 'GET_STYLES': return handleGetStyles()
    case 'GET_VARIABLES': return handleGetVariables()
    case 'FIND_NODES': return handleFindNodes(params as any)
    case 'EXPORT_NODE': return handleExportNode(params as any)
    case 'CREATE_FRAME': return handleCreateFrame(params as any)
    case 'CREATE_TEXT': return handleCreateText(params as any)
    case 'CREATE_RECTANGLE': return handleCreateRectangle(params as any)
    case 'CREATE_ELLIPSE': return handleCreateEllipse(params as any)
    case 'CREATE_COMPONENT': return handleCreateComponent(params as any)
    case 'CREATE_INSTANCE': return handleCreateInstance(params as any)
    case 'GROUP_NODES': return handleGroupNodes(params as any)
    case 'CREATE_AUTO_LAYOUT': return handleCreateAutoLayout(params as any)
    case 'SET_PROPERTY': return handleSetProperty(params as any)
    case 'SET_FILLS': return handleSetFills(params as any)
    case 'SET_STROKES': return handleSetStrokes(params as any)
    case 'SET_EFFECTS': return handleSetEffects(params as any)
    case 'SET_TEXT': return handleSetText(params as any)
    case 'RESIZE': return handleResize(params as any)
    case 'MOVE': return handleMove(params as any)
    case 'REPARENT': return handleReparent(params as any)
    case 'SET_CONSTRAINTS': return handleSetConstraints(params as any)
    case 'SET_CORNER_RADIUS': return handleSetCornerRadius(params as any)
    case 'DELETE_NODE': return handleDeleteNode(params as any)
    case 'DUPLICATE_NODE': return handleDuplicateNode(params as any)
    case 'SET_SELECTION': return handleSetSelection(params as any)
    case 'ZOOM_TO': return handleZoomTo(params as any)
    case 'NOTIFY': return handleNotify(params as any)
    case 'CREATE_VARIABLE_COLLECTION': return handleCreateVariableCollection(params as any)
    case 'BIND_VARIABLE': return handleBindVariable(params as any)
    case 'FIND_VARIABLES': return handleFindVariables(params as any)
    case 'BATCH': return handleBatch(params as any)
    case 'AUDIT_CLIPPED_TEXT': return handleAuditClippedText(params as any)
    case 'COMBINE_AS_VARIANTS': return handleCombineAsVariants(params as any)
    case 'SET_LAYOUT_ALIGN': return handleSetLayoutAlign(params as any)
    case 'SET_OPACITY': return handleSetOpacity(params as any)
    case 'GET_EDITOR_TYPE': return handleGetEditorType()
    case 'CREATE_STICKY': return handleCreateSticky(params as any)
    case 'CREATE_SHAPE_WITH_TEXT': return handleCreateShapeWithText(params as any)
    case 'CREATE_CONNECTOR': return handleCreateConnector(params as any)
    case 'CREATE_SECTION': return handleCreateSection(params as any)
    case 'CREATE_TABLE': return handleCreateTable(params as any)
    case 'CREATE_CODE_BLOCK': return handleCreateCodeBlock(params as any)
    case 'SET_FIGJAM_TEXT': return handleSetFigjamText(params as any)
    case 'EXPORT_VIEWPORT': return handleExportViewport(params as any)
    case 'EXPORT_SELECTION': return handleExportSelection(params as any)
    case 'EXPORT_REGION': return handleExportRegion(params as any)
    case 'GET_FILE_INFO': return handleGetFileInfo()
    case 'IMPORT_SVG': return handleImportSvg(params as any)
    case 'CREATE_TEXT_STYLE': return handleCreateTextStyle(params as any)
    case 'APPLY_TEXT_STYLE': return handleApplyTextStyle(params as any)
    case 'IMPORT_COMPONENT_BY_KEY': return handleImportComponentByKey(params as any)
    case 'SWAP_INSTANCE': return handleSwapInstance(params as any)
    case 'GET_COMPONENT_KEYS': return handleGetComponentKeys(params as any)
    default:
      throw new Error(`Unknown command: ${command}`)
  }
}

figma.ui.onmessage = async (msg: PluginRequest) => {
  const response: PluginResponse = { id: msg.id, success: false }

  try {
    response.data = await executeCommand(msg.command, msg.params ?? {})
    response.success = true
  } catch (err: any) {
    response.error = err.message ?? String(err)
  }

  figma.ui.postMessage(response)
}
