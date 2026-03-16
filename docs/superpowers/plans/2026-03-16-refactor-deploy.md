# App.tsx Refactor + Deploy Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Break App.tsx (1688 lines) into focused modules and deploy the current feature branch to Vercel production.

**Architecture:** Extract the 5 inline components and 2 hooks currently living in App.tsx into separate files. App.tsx becomes a thin orchestrator (~200 lines). Deployment via Vercel CLI after build passes.

**Tech Stack:** React 18, TypeScript, Vite, Tailwind, @xyflow/react, Vercel CLI

---

## Chunk 1: Shared types + pure helpers

### Task 1: Create `src/lib/types.ts` + `src/lib/globalRefs.ts`

**Files:**
- Create: `src/lib/types.ts` — TypeScript types + pure helpers only
- Create: `src/lib/globalRefs.ts` — runtime global refs
- Modify: `src/App.tsx`
- Modify: `src/components/StepModal.tsx`

> `getTemplateData` stays in `src/lib/templates.ts` where it already belongs. `_pushSnapshotRef` goes in `globalRefs.ts` (it's a runtime ref, not a type). `types.ts` is purely type definitions and stateless helper functions.

- [ ] **Step 1: Create `src/lib/types.ts`**

```ts
// src/lib/types.ts
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export function buildNodeData(type: string, variant?: string): Record<string, unknown> {
  switch (type) {
    case 'step':       return { title: 'Nova Etapa', description: 'Descrição da etapa', icon: 'Flag' }
    case 'emotion':    return { iconName: 'Meh', label: 'Neutro', value: 3 }
    case 'touchpoint': return { label: 'Canal', iconName: 'Smartphone', color: '#5B6EF5' }
    case 'sticky':     return { text: 'Duplo clique para editar...', color: '#fef08a' }
    case 'shape':      return { variant: variant ?? 'rect', color: '#5B6EF5', label: '' }
    case 'text':       return { text: 'Duplo clique para editar', color: '#0f172a', fontSize: 14 }
    case 'arrow':      return { color: '#5B6EF5', direction: 'right' }
    case 'lane':       return { label: 'Nova Faixa', color: '#5B6EF5', interactive: true }
    default:           return {}
  }
}

export function buildNodeStyle(type: string): React.CSSProperties | undefined {
  if (type === 'shape')  return { width: 120, height: 80 }
  if (type === 'text')   return { width: 180, height: 60 }
  if (type === 'arrow')  return { width: 140, height: 36 }
  if (type === 'sticky') return { width: 155, height: 155 }
  if (type === 'lane')   return { width: 1200, height: 160 }
  return undefined
}
```

- [ ] **Step 2: Create `src/lib/globalRefs.ts`**

```ts
// src/lib/globalRefs.ts
// Global ref so StepModal can push a history snapshot on close (undo fix).
// Documented pattern from CLAUDE.md — must remain a module-level singleton.
export const _pushSnapshotRef: { current: () => void } = { current: () => {} }
```

- [ ] **Step 3: Update App.tsx imports**

Remove `SaveStatus`, `_pushSnapshotRef`, `buildNodeData`, `buildNodeStyle` definitions from App.tsx. Add:
```ts
import { SaveStatus, buildNodeData, buildNodeStyle } from './lib/types'
import { _pushSnapshotRef } from './lib/globalRefs'
```

Leave `getTemplateData` in `src/lib/templates.ts` — no change needed there.

- [ ] **Step 4: Update StepModal.tsx import**

Change:
```ts
import { _pushSnapshotRef } from '../App'
```
to:
```ts
import { _pushSnapshotRef } from '../lib/globalRefs'
```

- [ ] **Step 5: Type check + build**

```bash
npx tsc --noEmit && npm run build
```
Expected: both exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/lib/types.ts src/lib/globalRefs.ts src/App.tsx src/components/StepModal.tsx
git commit -m "refactor: extract SaveStatus + node helpers to lib/types.ts, _pushSnapshotRef to lib/globalRefs.ts"
```

---

## Chunk 2: Extract hooks

### Task 2: Extract `useUndoRedo`

**Files:**
- Create: `src/canvas/useUndoRedo.ts`
- Modify: `src/App.tsx` (remove inline definition, add import)

- [ ] **Step 1: Create `src/canvas/useUndoRedo.ts`**

Move the `useUndoRedo` function verbatim from App.tsx lines ~108-161 into this file:

```ts
// src/canvas/useUndoRedo.ts
import { useCallback, useEffect, useRef } from 'react'
import type { Node, Edge } from '@xyflow/react'

const MAX_HISTORY = 30

export function useUndoRedo(
  nodes: Node[], edges: Edge[],
  setNodes: (nds: Node[] | ((nds: Node[]) => Node[])) => void,
  setEdges: (eds: Edge[] | ((eds: Edge[]) => Edge[])) => void,
  isFirstRender: React.MutableRefObject<boolean>
) {
  const stack   = useRef<{ nodes: Node[]; edges: Edge[] }[]>([])
  const pointer = useRef(-1)
  const skip    = useRef(false)
  const timer   = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    if (isFirstRender.current) return
    if (skip.current) { skip.current = false; return }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      stack.current = stack.current.slice(0, pointer.current + 1)
      stack.current.push({ nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) })
      if (stack.current.length > MAX_HISTORY) stack.current.shift()
      pointer.current = stack.current.length - 1
    }, 400)
  }, [nodes, edges])

  const undo = useCallback(() => {
    if (pointer.current <= 0) return
    pointer.current -= 1
    const s = stack.current[pointer.current]
    if (!s) return
    skip.current = true
    setNodes(s.nodes)
    setEdges(s.edges)
  }, [setNodes, setEdges])

  const redo = useCallback(() => {
    if (pointer.current >= stack.current.length - 1) return
    pointer.current += 1
    const s = stack.current[pointer.current]
    if (!s) return
    skip.current = true
    setNodes(s.nodes)
    setEdges(s.edges)
  }, [setNodes, setEdges])

  const pushNow = useCallback(() => {
    stack.current = stack.current.slice(0, pointer.current + 1)
    stack.current.push({ nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) })
    if (stack.current.length > MAX_HISTORY) stack.current.shift()
    pointer.current = stack.current.length - 1
  }, [nodes, edges])

  return { undo, redo, pushNow }
}
```

- [ ] **Step 2: Update App.tsx**

Remove `useUndoRedo` definition from App.tsx and add:
```ts
import { useUndoRedo } from './canvas/useUndoRedo'
```

- [ ] **Step 3: Type check + build**

```bash
npx tsc --noEmit && npm run build
```
Expected: both exit 0.

- [ ] **Step 4: Commit**

```bash
git add src/canvas/useUndoRedo.ts src/App.tsx
git commit -m "refactor: extract useUndoRedo hook to src/canvas/useUndoRedo.ts"
```

---

## Chunk 3: Extract modals (TemplatePicker + BoardSettingsModal)

> QuickConnectMenu is extracted **after** FlowCanvas (Task 6) because it is consumed inside FlowCanvas's render, not at the App level. Extracting it now would require it to import types defined in FlowCanvas before FlowCanvas exists as a separate file.

### Task 3: Extract TemplatePicker and BoardSettingsModal

**Files:**
- Create: `src/components/modals/TemplatePicker.tsx`
- Create: `src/components/modals/BoardSettingsModal.tsx`
- Modify: `src/App.tsx`

> Before coding, read App.tsx to locate `function TemplatePicker` and `function BoardSettingsModal`. Note their exact props interface.

---

### Task 4: Read and extract the two modals

**Files:**
- Create: `src/components/modals/TemplatePicker.tsx`
- Create: `src/components/modals/BoardSettingsModal.tsx`
- Modify: `src/App.tsx`

> **Note:** Before coding, read App.tsx to locate the exact line ranges for `TemplatePicker` and `BoardSettingsModal`. Look for their function definitions and identify all props they receive from App.

- [ ] **Step 1: Locate modal functions in App.tsx**

Search for `function TemplatePicker` and `function BoardSettingsModal` in App.tsx. Note the props each receives (board name, save handlers, etc.).

- [ ] **Step 2: Create `src/components/modals/TemplatePicker.tsx`**

Move the `TemplatePicker` component verbatim. It will need imports for `TEMPLATES` from `../../lib/templates` and relevant Lucide icons. Export it as a named export.

- [ ] **Step 3: Create `src/components/modals/BoardSettingsModal.tsx`**

Move the `BoardSettingsModal` component verbatim. Export as named export.

- [ ] **Step 4: Update App.tsx imports**

```ts
import { TemplatePicker } from './components/modals/TemplatePicker'
import { BoardSettingsModal } from './components/modals/BoardSettingsModal'
```

Remove the inline function definitions.

- [ ] **Step 5: Build check**

```bash
npm run build
```
Expected: exits 0.

- [ ] **Step 6: Commit**

```bash
git add src/components/modals/ src/App.tsx
git commit -m "refactor: extract TemplatePicker and BoardSettingsModal to src/components/modals/"
```

---

## Chunk 4: Extract Header + ShareDropdown

### Task 5: Extract `Header` + `ShareDropdown`

**Files:**
- Create: `src/components/Header/Header.tsx`
- Create: `src/components/Header/ShareDropdown.tsx`
- Modify: `src/App.tsx`

> Header contains (or directly renders) `ShareDropdown`. Both must be extracted together to avoid a reverse import (child importing from App root). Read App.tsx to find both function definitions and their prop interfaces before coding.

- [ ] **Step 1: Identify props in App.tsx**

Search for `function Header(` and `function ShareDropdown(` (or inline JSX) in App.tsx. Copy the exact props type for each.

- [ ] **Step 2: Create `src/components/Header/ShareDropdown.tsx`**

Move the ShareDropdown component verbatim. Export as named export.

- [ ] **Step 3: Create `src/components/Header/Header.tsx`**

Move the `Header` function and `SaveBadge` sub-component verbatim. Import ShareDropdown from `./ShareDropdown`. Add:
```ts
import type { SaveStatus } from '../../lib/types'
import type { Board } from '../../lib/supabase'
```

Export `Header` as named export.

- [ ] **Step 4: Update App.tsx**

```ts
import { Header } from './components/Header/Header'
```

Remove inline definitions of Header, SaveBadge, ShareDropdown.

- [ ] **Step 5: Type check + build**

```bash
npx tsc --noEmit && npm run build
```
Expected: both exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/components/Header/ src/App.tsx
git commit -m "refactor: extract Header + ShareDropdown to src/components/Header/"
```

---

## Chunk 5: Extract FlowCanvas + QuickConnectMenu

### Task 6: Extract `FlowCanvas` + `QuickConnectMenu`

**Files:**
- Create: `src/canvas/FlowCanvas.tsx`
- Create: `src/components/modals/QuickConnectMenu.tsx`
- Modify: `src/App.tsx`

> Largest extraction (~600 lines for FlowCanvas + 100 lines for QuickConnectMenu). FlowCanvas already has a defined props interface in App.tsx. QuickConnectMenu is rendered inside FlowCanvas, so both are extracted together. `nodeTypes` and `edgeTypes` must be declared as **module-level constants** inside FlowCanvas.tsx (not as props, not remaining in App.tsx) — this is required by CLAUDE.md to prevent re-creation on every render.

- [ ] **Step 1: Create `src/components/modals/QuickConnectMenu.tsx`**

Move the `QCOption` type, `QC_JOURNEY`, `QC_SHAPES` constants, and `QuickConnectMenu` function verbatim from App.tsx. Add named export.

- [ ] **Step 2: Create `src/canvas/FlowCanvas.tsx`**

Move `FlowCanvas` function verbatim from App.tsx. The file needs all React Flow imports, node type imports, component imports, and the `useUndoRedo` import:

```ts
// src/canvas/FlowCanvas.tsx
import { useCallback, useState, useEffect, useRef, useMemo } from 'react'
import {
  ReactFlow, MiniMap, Controls, Background, BackgroundVariant,
  useNodesState, useEdgesState, addEdge, reconnectEdge, useReactFlow,
  MarkerType, ConnectionMode,
  type NodeTypes, type EdgeTypes, type Connection, type Edge, type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { toPng } from 'html-to-image'
import { /* all Lucide icons used inside FlowCanvas */ } from 'lucide-react'

import { StepNode }       from '../components/StepNode'
import { EmotionNode }    from '../components/EmotionNode'
import { TouchpointNode } from '../components/TouchpointNode'
import { StickyNode }     from '../components/StickyNode'
import { LaneNode }       from '../components/LaneNode'
import { ShapeNode }      from '../components/ShapeNode'
import { TextNode }       from '../components/TextNode'
import { ArrowNode }      from '../components/ArrowNode'
import { Dock }           from '../components/Dock'
import { AlignmentBar }   from '../components/AlignmentBar'
import { EditableEdge }   from '../components/EditableEdge'
import { ContextMenu, type ContextMenuItem } from '../components/ContextMenu'
import { QuickConnectMenu } from '../components/modals/QuickConnectMenu'
import { useUndoRedo }    from './useUndoRedo'
import { saveBoard }      from '../lib/supabase'
import { buildNodeData, buildNodeStyle, _pushSnapshotRef, type SaveStatus } from '../lib/types'

// nodeTypes and edgeTypes must be defined OUTSIDE the component
const nodeTypes: NodeTypes = {
  step: StepNode, emotion: EmotionNode, touchpoint: TouchpointNode,
  sticky: StickyNode, lane: LaneNode, shape: ShapeNode,
  text: TextNode, arrow: ArrowNode,
}
const edgeTypes: EdgeTypes = { editable: EditableEdge }

export type FlowCanvasProps = {
  boardId: string
  initialBoardNodes: Node[]
  initialBoardEdges: Edge[]
  onSaveStatus: (s: SaveStatus) => void
  onRegisterExport: (json: () => void, png: () => void) => void
  presentationMode: boolean
  onTogglePresentation: () => void
}

export function FlowCanvas(props: FlowCanvasProps) {
  // [paste FlowCanvas body verbatim]
}
```

- [ ] **Step 2: Update App.tsx**

Remove FlowCanvas definition, nodeTypes, edgeTypes, defaultEdgeOptions from App.tsx. Add:
```ts
import { FlowCanvas } from './canvas/FlowCanvas'
```

- [ ] **Step 3: Build check**

```bash
npm run build
```
Expected: exits 0.

- [ ] **Step 4: Manual smoke test**

```bash
npm run dev
```
Open http://localhost:5173. Verify:
- [ ] Canvas loads with nodes
- [ ] Can add a new node via Dock
- [ ] Can drag nodes
- [ ] Undo/redo works (Ctrl+Z / Ctrl+Y)
- [ ] Auto-save fires (check "Salvo" badge)
- [ ] Context menu appears on right-click
- [ ] Quick connect works (drag edge to empty space)

- [ ] **Step 5: Commit**

```bash
git add src/canvas/FlowCanvas.tsx src/App.tsx
git commit -m "refactor: extract FlowCanvas to src/canvas/FlowCanvas.tsx — App.tsx now ~200 lines"
```

---

## Chunk 7: Deploy to Vercel

### Task 7: Deploy to production

**Files:**
- Create: `vercel.json`
- No code changes

- [ ] **Step 1: Create `vercel.json`**

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "rewrites": [{ "source": "/((?!assets/).*)", "destination": "/index.html" }]
}
```

The SPA rewrite pattern `/((?!assets/).*)` routes all non-asset paths to `/index.html` without redirecting static files. This is needed for React Router deep links (added in auth plan).

- [ ] **Step 2: Verify env vars are set in Vercel dashboard BEFORE deploying**

Go to Vercel → Project Settings → Environment Variables. Confirm both are present:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

**Do not deploy if these are missing** — the app will crash on load.

- [ ] **Step 3: Deploy**

```bash
vercel --prod
```

If Vercel CLI is not installed or not linked:
```bash
npm i -g vercel
vercel login
vercel link
vercel --prod
```

Expected output: deployment URL (e.g., `https://morph-board.vercel.app`).

- [ ] **Step 4: Smoke test production**

Open the production URL. Verify:
- [ ] App loads without blank screen
- [ ] Canvas displays existing boards
- [ ] Auto-save works (check network tab for Supabase calls)

- [ ] **Step 5: Commit vercel.json**

```bash
git add vercel.json
git commit -m "chore: add vercel.json with SPA rewrite rule"
```

---

## Summary

After this plan, the codebase will be:

```
src/
  canvas/
    FlowCanvas.tsx     ~600 lines (extracted)
    useUndoRedo.ts     ~55 lines (extracted)
  components/
    Header/
      Header.tsx       ~150 lines (extracted)
    modals/
      QuickConnectMenu.tsx    ~100 lines (extracted)
      TemplatePicker.tsx      ~90 lines (extracted)
      BoardSettingsModal.tsx  ~100 lines (extracted)
  lib/
    types.ts           ~60 lines (new)
  App.tsx              ~200 lines (down from 1688)
```

Production deployed to Vercel. Ready for auth plan.
