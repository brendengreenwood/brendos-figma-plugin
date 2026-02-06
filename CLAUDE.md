# AI Canvas Bridge

Figma plugin + WebSocket relay that lets Claude Code control Figma programmatically.

## Architecture

```
Agent Script (Node.js) ←→ WebSocket ←→ Relay Server (:9090) ←→ WebSocket ←→ Figma Plugin UI ←→ postMessage ←→ Plugin Main Thread
```

- **plugin/** — Figma plugin (code.ts, ui.html, manifest.json). Compiles to es2017 (Figma sandbox limitation).
- **server/relay.ts** — WebSocket relay on port 9090. Routes messages between plugin and agent.
- **server/agent-client.ts** — `FigmaAgent` class for agent scripts. Typed methods for all Figma operations.
- **examples/** — Agent scripts that connect and manipulate Figma files.
- **snapshots/** — JSON dumps of Figma file state. Read these to understand what's in a file without connecting.

## Running

```bash
npm run relay              # Start relay server (keep running)
npm run build:plugin       # After editing plugin/code.ts
npm run build:client       # After editing server/agent-client.ts
npx tsx examples/<script>  # Run agent scripts
```

The plugin auto-connects to ws://localhost:9090 when opened in Figma or FigJam.

## Plugin Commands

Read/query: GET_SELECTION, GET_NODE, GET_PAGE, GET_STYLES, GET_VARIABLES, FIND_NODES, FIND_VARIABLES, EXPORT_NODE

Create: CREATE_FRAME, CREATE_TEXT, CREATE_RECTANGLE, CREATE_ELLIPSE, CREATE_COMPONENT, CREATE_INSTANCE, CREATE_VARIABLE_COLLECTION

Modify: SET_PROPERTY, SET_FILLS, SET_STROKES, SET_EFFECTS, SET_TEXT, SET_CORNER_RADIUS, SET_OPACITY, SET_LAYOUT_ALIGN, RESIZE, MOVE, REPARENT, SET_CONSTRAINTS, CREATE_AUTO_LAYOUT, BIND_VARIABLE

Organize: DELETE_NODE, DUPLICATE_NODE, GROUP_NODES, SET_SELECTION, ZOOM_TO, NOTIFY, COMBINE_AS_VARIANTS, BATCH

FigJam: CREATE_STICKY, CREATE_SHAPE_WITH_TEXT, CREATE_CONNECTOR, CREATE_SECTION, CREATE_TABLE, CREATE_CODE_BLOCK, SET_FIGJAM_TEXT

Context: GET_EDITOR_TYPE, GET_FILE_INFO

Screenshot: EXPORT_VIEWPORT, EXPORT_SELECTION, EXPORT_REGION

## Agent Client Features

The `FigmaAgent` class includes these advanced features:

**Auto-snapshot**: `new FigmaAgent({ autoSnapshot: true })` — Automatically captures file context on connect.

**Screenshot methods**: `exportViewport()`, `exportSelection()`, `exportRegion()` — Capture canvas as base64 PNG.

**Layout helpers**: `createAutoLayoutFrame()`, `createCard()`, `createButton()`, `createStack()` — Higher-level component builders.

**Validation**: All methods validate node IDs and colors before sending to plugin.

**Transactions**: `agent.transaction(async (tx) => { ... })` — Auto-rollback on errors.

**Session tracking**: `getSessionNodes()`, `cleanupSession()` — Track and cleanup created nodes.

**Snapshot persistence**: `saveSnapshot()`, `loadSnapshot()` — Save/load file context to JSON.

## Known Constraints

- esbuild target must be `es2017` — Figma sandbox doesn't support `??` or `?.`
- Use `figma.ui.onmessage` (lowercase), not `onMessage`
- IBM Plex Sans styles: Thin, Light, Regular, Medium, Bold (no SemiBold)
- IBM Plex Mono styles: Regular, Medium
- Agent scripts work via `npx tsx examples/<file>.ts` (inline `node -e` breaks with complex scripts)
- Figma plugins cannot dock to sidebar — floating window only (sized 280x200)
- `setBoundVariableForPaint` for fill/stroke variable binding, `setBoundVariable` for scalar fields
- FigJam nodes (sticky, shape_with_text, connector, table cells) have `.text` sublayer, not TextNode — use SET_FIGJAM_TEXT, not SET_TEXT
- Figma-only commands (components, variables, auto-layout, constraints) throw errors in FigJam context
- SectionNode uses `resizeWithoutConstraints` internally; RESIZE command handles this
- Connector colors use strokes, not fills — use SET_STROKES on connector nodes

## Multi-Project Workflow

This plugin works with any Figma file. To switch between projects:

1. Before switching: `npx tsx examples/snapshot.ts <project-name>`
2. Open new Figma file, run the plugin
3. On return: read `snapshots/<project-name>.json` to restore context

## Current File: Design System

Read `snapshots/design-system.json` for full state. Summary:

### Design Tokens (canvas sections 01-06)

**Colors — dark mode, developer tool aesthetic**
- Gray: 12-step scale (50-950), #F9FAFB to #0B0F19
- Blue brand: 10-step (50-900), #EFF6FF to #1E3A8A
- Status: green, amber, red (400/500/600/900 each)
- Semantic: bg/primary, bg/secondary, bg/tertiary, text/primary, text/secondary, text/muted, border/default, border/strong, accent/default, accent/hover, accent/muted, status/success, status/warning, status/error

**Typography** — IBM Plex Sans (UI) + IBM Plex Mono (code/data)

**Spacing** — 4px base: 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64

**Radius** — none(0), sm(4), md(8), lg(12), xl(16), full(9999)

### Variable Collections (67 total)
- Primitives / Gray (12 COLOR)
- Primitives / Blue (10 COLOR)
- Primitives / Status (12 COLOR)
- Semantic / Dark (16 COLOR)
- Spacing (11 FLOAT)
- Radius (6 FLOAT)

### Component Library (Atomic Design)

Asset picker uses `/` naming for folder hierarchy.

**Atoms/**
- Button / Primary — State: Default, Hover, Active, Focus, Disabled, Loading
- Button / Secondary — State: Default, Hover, Active, Focus, Disabled, Loading
- Button / Ghost — State: Default, Hover, Active, Focus, Disabled, Loading
- Badge — Status: Success, Warning, Error
- Input — State: Default, Focused, Error, Disabled

**Molecules/**
- Nav Item — State: Default, Hover, Active
- Window Chrome (standalone)
- Status Bar (standalone)

**Organisms/**
- Contract Card — State: Default, Hover, Selected
- Code Block (standalone)

### Canvas Layout
- y=0: Page Title
- y=160-2860: Design token sections (01-06)
- y=2960: 07 / Atoms section header
- y=3528: 08 / Molecules section header
- y=3908: 09 / Organisms section header

All components use auto-layout, variable bindings to design tokens, and proper variant properties.
