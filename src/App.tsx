import { useCallback, useState, useEffect, useRef } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  MiniMap,
  Controls,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  addEdge,
  reconnectEdge,
  useReactFlow,
  MarkerType,
  ConnectionMode,
  type NodeTypes,
  type EdgeTypes,
  type Connection,
  type Edge,
  type Node,
  type FinalConnectionState,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { toPng } from 'html-to-image'

import {
  Link2, ChevronDown, Map, CheckCircle2, Loader2, AlertCircle,
  Pencil, Plus, Trash2, LayoutTemplate, X, Check, LayoutGrid,
  Copy, Scissors, CopyPlus, StickyNote, Footprints, FileJson, Image,
  Square, Circle, Diamond, Hexagon, Type, ArrowRight, Rows3, Smile, Keyboard,
} from 'lucide-react'

import { StepNode }       from './components/StepNode'
import { EmotionNode }    from './components/EmotionNode'
import { TouchpointNode } from './components/TouchpointNode'
import { StickyNode }     from './components/StickyNode'
import { LaneNode }       from './components/LaneNode'
import { ShapeNode }      from './components/ShapeNode'
import { TextNode }       from './components/TextNode'
import { ArrowNode }      from './components/ArrowNode'
import { Dock }           from './components/Dock'
import { EditableEdge }   from './components/EditableEdge'
import { ContextMenu, type ContextMenuItem } from './components/ContextMenu'
import { initialNodes, initialEdges } from './lib/initialData'
import {
  loadOrCreateBoard, saveBoard, renameBoard,
  listBoards, createBoard, deleteBoard, loadBoard,
  type Board,
} from './lib/supabase'
import { TEMPLATES, TEMPLATE_BLANK, TEMPLATE_FUNIL, TEMPLATE_SUPORTE, type TemplateId } from './lib/templates'
import { getIcon } from './lib/icons'

// ─── Node / Edge types ────────────────────────────────────────────────────────
const nodeTypes: NodeTypes = {
  step: StepNode, emotion: EmotionNode, touchpoint: TouchpointNode,
  sticky: StickyNode, lane: LaneNode, shape: ShapeNode,
  text: TextNode, arrow: ArrowNode,
}
const edgeTypes: EdgeTypes = { editable: EditableEdge }

const defaultEdgeOptions = {
  type: 'editable', reconnectable: true,
  markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: '#94a3b8' },
  data: { edgeType: 'smoothstep', lineStyle: 'solid', color: '#94a3b8', strokeWidth: 1.5 },
}

// ─── Default node data / style per type ──────────────────────────────────────
function buildNodeData(type: string, variant?: string): Record<string, unknown> {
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

function buildNodeStyle(type: string): React.CSSProperties | undefined {
  if (type === 'shape')  return { width: 120, height: 80 }
  if (type === 'text')   return { width: 180, height: 60 }
  if (type === 'arrow')  return { width: 140, height: 36 }
  if (type === 'sticky') return { width: 155, height: 155 }
  if (type === 'lane')   return { width: 1200, height: 160 }
  return undefined
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

// ─── Template data resolver ───────────────────────────────────────────────────
function getTemplateData(id: TemplateId): { nodes: Node[]; edges: Edge[] } {
  if (id === 'funil')   return TEMPLATE_FUNIL
  if (id === 'suporte') return TEMPLATE_SUPORTE
  if (id === 'blank')   return TEMPLATE_BLANK
  return { nodes: initialNodes, edges: initialEdges }
}

// ─── Undo / Redo history ─────────────────────────────────────────────────────
const MAX_HISTORY = 30

function useUndoRedo(
  nodes: Node[], edges: Edge[],
  setNodes: (nds: Node[] | ((nds: Node[]) => Node[])) => void,
  setEdges: (eds: Edge[] | ((eds: Edge[]) => Edge[])) => void,
  isFirstRender: React.MutableRefObject<boolean>
) {
  const stack   = useRef<{ nodes: Node[]; edges: Edge[] }[]>([])
  const pointer = useRef(-1)
  const skip    = useRef(false)
  const timer   = useRef<ReturnType<typeof setTimeout>>()

  // Push snapshot after 400ms of inactivity
  useEffect(() => {
    if (isFirstRender.current) return
    if (skip.current) { skip.current = false; return }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      // Truncate forward history on new change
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

  return { undo, redo }
}

// ─── Quick Connect Menu ───────────────────────────────────────────────────────
const QUICK_CONNECT_OPTIONS: { label: string; type: string; variant?: string; icon: React.ReactNode; color: string }[] = [
  { label: 'Etapa',      type: 'step',                        icon: <Footprints size={14} />, color: '#5B6EF5' },
  { label: 'Canal',      type: 'touchpoint',                  icon: <Smile size={14} />,      color: '#0ea5e9' },
  { label: 'Post-it',    type: 'sticky',                      icon: <StickyNote size={14} />, color: '#f59e0b' },
  { label: 'Caixa',      type: 'shape', variant: 'rect',      icon: <Square size={14} />,     color: '#64748b' },
  { label: 'Círculo',    type: 'shape', variant: 'circle',    icon: <Circle size={14} />,     color: '#64748b' },
  { label: 'Losango',    type: 'shape', variant: 'diamond',   icon: <Diamond size={14} />,    color: '#64748b' },
  { label: 'Hexágono',   type: 'shape', variant: 'hexagon',   icon: <Hexagon size={14} />,    color: '#64748b' },
  { label: 'Texto',      type: 'text',                        icon: <Type size={14} />,       color: '#64748b' },
  { label: 'Seta',       type: 'arrow',                       icon: <ArrowRight size={14} />, color: '#64748b' },
  { label: 'Faixa',      type: 'lane',                        icon: <Rows3 size={14} />,      color: '#64748b' },
]

function QuickConnectMenu({
  x, y, sourceNode, onSelect, onClose,
}: {
  x: number; y: number; sourceNode: Node
  onSelect: (type: string, variant?: string, clone?: boolean) => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const menuWidth = 180, menuHeight = (QUICK_CONNECT_OPTIONS.length + 1) * 34 + 16
  const cx = Math.min(x, window.innerWidth  - menuWidth  - 8)
  const cy = Math.min(y, window.innerHeight - menuHeight - 8)

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as globalThis.Node)) onClose() }
    const hk = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', h)
    window.addEventListener('keydown', hk)
    return () => { document.removeEventListener('mousedown', h); window.removeEventListener('keydown', hk) }
  }, [onClose])

  const btnStyle = (color = '#334155'): React.CSSProperties => ({
    width: '100%', display: 'flex', alignItems: 'center', gap: '8px',
    padding: '6px 10px', borderRadius: '7px', border: 'none',
    background: 'transparent', cursor: 'pointer', textAlign: 'left',
    fontSize: '12px', fontWeight: 500, color,
  })

  return (
    <div ref={ref} style={{
      position: 'fixed', left: cx, top: cy, zIndex: 99999, minWidth: `${menuWidth}px`,
      background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px',
      padding: '5px', boxShadow: '0 8px 32px rgba(0,0,0,0.13)',
      fontFamily: "'DM Sans', sans-serif",
    }}>
      <p style={{ fontSize: '9px', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '4px 10px 6px', padding: 0 }}>
        Conectar a…
      </p>
      {/* Clone option first */}
      <button
        style={{ ...btnStyle('#5B6EF5'), fontWeight: 600, background: 'rgba(91,110,245,0.06)' }}
        onClick={() => onSelect(sourceNode.type ?? 'step', (sourceNode.data as Record<string,unknown>)?.variant as string | undefined, true)}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(91,110,245,0.12)' }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(91,110,245,0.06)' }}
      >
        <Copy size={14} style={{ opacity: 0.7 }} />
        Clonar tipo atual
      </button>
      <div style={{ height: '1px', background: '#e2e8f0', margin: '4px 0' }} />
      {QUICK_CONNECT_OPTIONS.map((opt) => (
        <button
          key={opt.type + (opt.variant ?? '')}
          style={btnStyle()}
          onClick={() => onSelect(opt.type, opt.variant)}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
        >
          <span style={{ color: opt.color, opacity: 0.8, display: 'flex' }}>{opt.icon}</span>
          {opt.label}
        </button>
      ))}
    </div>
  )
}

// ─── Flow Canvas ──────────────────────────────────────────────────────────────
function FlowCanvas({
  boardId, initialBoardNodes, initialBoardEdges, onSaveStatus,
}: {
  boardId: string
  initialBoardNodes: Node[]
  initialBoardEdges: Edge[]
  onSaveStatus: (s: SaveStatus) => void
}) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialBoardNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialBoardEdges)
  const [showMinimap, setShowMinimap]   = useState(false)
  const [aligning, setAligning]         = useState(false)
  const [ctxMenu, setCtxMenu]           = useState<{ x: number; y: number; items: ContextMenuItem[] } | null>(null)
  const [quickConnect, setQuickConnect] = useState<{ x: number; y: number; sourceNode: Node } | null>(null)
  const [exporting, setExporting]       = useState(false)

  const { screenToFlowPosition, fitView } = useReactFlow()

  const saveTimer         = useRef<ReturnType<typeof setTimeout>>()
  const isFirstRender     = useRef(true)
  const clipboard         = useRef<Node[]>([])
  const connectingNodeRef = useRef<Node | null>(null)
  const flowWrapperRef    = useRef<HTMLDivElement>(null)

  const { undo, redo } = useUndoRedo(nodes, edges, setNodes as never, setEdges as never, isFirstRender)

  // ── Auto-save (1.5s debounce) ──────────────────────────────────────────────
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return }
    if (boardId === 'offline') return
    onSaveStatus('saving')
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      try {
        await saveBoard(boardId, nodes, edges)
        onSaveStatus('saved')
        setTimeout(() => onSaveStatus('idle'), 2500)
      } catch {
        onSaveStatus('error')
      }
    }, 1500)
    return () => clearTimeout(saveTimer.current)
  }, [nodes, edges])

  // ── Lane-aware auto-align ──────────────────────────────────────────────────
  // Uses selected nodes if any are selected, otherwise all non-lane nodes.
  const LANE_ROW: Record<string, { y: number; xGap: number; xStart: number }> = {
    step:       { y: 26,  xGap: 260, xStart: 80 },
    touchpoint: { y: 210, xGap: 260, xStart: 110 },
    emotion:    { y: 374, xGap: 260, xStart: 135 },
    sticky:     { y: 528, xGap: 200, xStart: 95 },
  }

  const handleAutoAlign = useCallback(() => {
    setAligning(true)
    const hasSelection = nodes.some((n) => n.selected && n.type !== 'lane')
    const candidates   = nodes.filter((n) => n.type !== 'lane' && (hasSelection ? n.selected : true))

    const groups: Record<string, Node[]> = {}
    const freelance: Node[] = []

    for (const node of candidates) {
      const t = node.type ?? 'other'
      if (t in LANE_ROW) { groups[t] = groups[t] ?? []; groups[t].push(node) }
      else freelance.push(node)
    }

    const pos: Record<string, { x: number; y: number }> = {}

    for (const [type, bucket] of Object.entries(groups)) {
      const row = LANE_ROW[type]
      bucket.sort((a, b) => a.position.x - b.position.x).forEach((n, i) => {
        pos[n.id] = { x: row.xStart + i * row.xGap, y: row.y }
      })
    }

    // Freelance nodes: simple row below lanes
    freelance.sort((a, b) => a.position.x - b.position.x).forEach((n, i) => {
      pos[n.id] = { x: 80 + i * 180, y: 720 + (i % 2 === 0 ? 0 : 60) }
    })

    setNodes((nds) => nds.map((n) => pos[n.id] ? { ...n, position: pos[n.id] } : n))
    setTimeout(() => { fitView({ padding: 0.12, duration: 450 }); setTimeout(() => setAligning(false), 500) }, 50)
  }, [nodes, setNodes, fitView])

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      // Skip when typing in inputs
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return

      const meta = e.metaKey || e.ctrlKey

      // Ctrl+A — select all non-lane nodes
      if (meta && e.key === 'a' && !e.shiftKey) {
        e.preventDefault()
        setNodes((nds) => nds.map((n) => n.type === 'lane' ? n : { ...n, selected: true }))
        return
      }

      // Ctrl+C — copy selected
      if (meta && e.key === 'c') {
        clipboard.current = nodes.filter((n) => n.selected && n.type !== 'lane')
        return
      }

      // Ctrl+X — cut selected (copy + delete)
      if (meta && e.key === 'x') {
        clipboard.current = nodes.filter((n) => n.selected && n.type !== 'lane')
        setNodes((nds) => nds.filter((n) => !n.selected || n.type === 'lane'))
        setEdges((eds) => {
          const kept = new Set(nodes.filter((n) => !n.selected || n.type === 'lane').map((n) => n.id))
          return eds.filter((e) => kept.has(e.source) && kept.has(e.target))
        })
        return
      }

      // Ctrl+V — paste
      if (meta && e.key === 'v' && clipboard.current.length) {
        e.preventDefault()
        const now = Date.now()
        const pasted = clipboard.current.map((n, i) => ({
          ...n,
          id: `${n.type}-${now}-${i}`,
          position: { x: n.position.x + 32, y: n.position.y + 32 },
          selected: true,
        }))
        setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), ...pasted])
        return
      }

      // Ctrl+D — duplicate selected
      if (meta && e.key === 'd') {
        e.preventDefault()
        const selected = nodes.filter((n) => n.selected && n.type !== 'lane')
        if (!selected.length) return
        const now = Date.now()
        const duped = selected.map((n, i) => ({
          ...n,
          id: `${n.type}-${now}-${i}`,
          position: { x: n.position.x + 24, y: n.position.y + 24 },
          selected: true,
        }))
        setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), ...duped])
        return
      }

      // Ctrl+Z — undo
      if (meta && !e.shiftKey && e.key === 'z') { e.preventDefault(); undo(); return }

      // Ctrl+Shift+Z / Ctrl+Y — redo
      if ((meta && e.shiftKey && e.key === 'z') || (meta && e.key === 'y')) { e.preventDefault(); redo(); return }

      // Ctrl+Shift+A — auto-align
      if (meta && e.shiftKey && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); handleAutoAlign(); return }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [nodes, setNodes, setEdges, undo, redo, handleAutoAlign])

  // ── Connect / Reconnect ───────────────────────────────────────────────────
  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) =>
      setEdges((eds) => reconnectEdge(oldEdge, newConnection, eds)),
    [setEdges]
  )

  const onConnect = useCallback(
    (connection: Connection) =>
      setEdges((eds) =>
        addEdge({
          ...connection, type: 'editable',
          markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: '#5B6EF5' },
          data: { edgeType: 'smoothstep', lineStyle: 'solid', color: '#5B6EF5', strokeWidth: 1.5 },
        }, eds)
      ),
    [setEdges]
  )

  // ── Add node ──────────────────────────────────────────────────────────────
  const addNode = useCallback(
    (type: string, variant?: string) => {
      const position = screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 })
      const style    = buildNodeStyle(type)
      const isLane   = type === 'lane'
      const newNode: Node = {
        id:   `${type}-${Date.now()}`,
        type,
        position,
        data: buildNodeData(type, variant),
        zIndex: isLane ? -1 : 1,
        ...(style && { style }),
      }
      setNodes((nds) => [...nds, newNode])
    },
    [screenToFlowPosition, setNodes]
  )

  // ── Context menu handlers ─────────────────────────────────────────────────
  const onNodeContextMenu = useCallback((e: React.MouseEvent, node: Node) => {
    e.preventDefault()
    const items: ContextMenuItem[] = [
      { type: 'action', label: 'Duplicar', icon: <CopyPlus size={13} />, shortcut: 'Ctrl+D', onClick: () => {
        const now = Date.now()
        setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), {
          ...node, id: `${node.type}-${now}`,
          position: { x: node.position.x + 24, y: node.position.y + 24 }, selected: true,
        }])
      }},
      { type: 'action', label: 'Copiar', icon: <Copy size={13} />, shortcut: 'Ctrl+C', onClick: () => { clipboard.current = [node] }},
      { type: 'action', label: 'Recortar', icon: <Scissors size={13} />, shortcut: 'Ctrl+X', onClick: () => {
        clipboard.current = [node]
        setNodes((nds) => nds.filter((n) => n.id !== node.id))
        setEdges((eds) => eds.filter((e) => e.source !== node.id && e.target !== node.id))
      }},
      { type: 'separator' },
      { type: 'action', label: 'Excluir', icon: <Trash2 size={13} />, shortcut: 'Delete', danger: true, onClick: () => {
        setNodes((nds) => nds.filter((n) => n.id !== node.id))
        setEdges((eds) => eds.filter((e) => e.source !== node.id && e.target !== node.id))
      }},
    ]
    setCtxMenu({ x: e.clientX, y: e.clientY, items })
  }, [setNodes, setEdges])

  const onPaneContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    const position = screenToFlowPosition({ x: e.clientX, y: e.clientY })
    const hasCb = clipboard.current.length > 0
    const items: ContextMenuItem[] = [
      ...(hasCb ? [{
        type: 'action' as const, label: 'Colar', icon: <Copy size={13} />, shortcut: 'Ctrl+V',
        onClick: () => {
          const now = Date.now()
          const pasted = clipboard.current.map((n, i) => ({
            ...n, id: `${n.type}-${now}-${i}`,
            position: { x: position.x + i * 24, y: position.y + i * 24 }, selected: true,
          }))
          setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), ...pasted])
        },
      }] : []),
      { type: 'action', label: 'Adicionar Etapa', icon: <Footprints size={13} />, onClick: () => addNode('step') },
      { type: 'action', label: 'Adicionar Post-it', icon: <StickyNote size={13} />, onClick: () => addNode('sticky') },
      { type: 'separator' },
      { type: 'action', label: 'Auto-organizar', icon: <LayoutGrid size={13} />, shortcut: 'Ctrl+Shift+A', onClick: handleAutoAlign },
      { type: 'action', label: 'Selecionar tudo', shortcut: 'Ctrl+A', onClick: () => setNodes((nds) => nds.map((n) => n.type === 'lane' ? n : { ...n, selected: true })) },
    ]
    setCtxMenu({ x: e.clientX, y: e.clientY, items })
  }, [screenToFlowPosition, setNodes, addNode, handleAutoAlign])

  // ── Quick connect (drag edge to empty space) ──────────────────────────────
  const onConnectStart = useCallback((_: React.MouseEvent | React.TouchEvent, { nodeId }: { nodeId: string | null }) => {
    if (nodeId) connectingNodeRef.current = nodes.find((n) => n.id === nodeId) ?? null
  }, [nodes])

  const onConnectEnd = useCallback((event: MouseEvent | TouchEvent, state: FinalConnectionState) => {
    if (!state.isValid && connectingNodeRef.current) {
      const { clientX, clientY } = 'touches' in event
        ? (event as TouchEvent).changedTouches[0]
        : event as MouseEvent
      setQuickConnect({ x: clientX, y: clientY, sourceNode: connectingNodeRef.current })
    }
    connectingNodeRef.current = null
  }, [])

  const handleQuickConnectSelect = useCallback((type: string, variant?: string, clone = false) => {
    if (!quickConnect) return
    const position = screenToFlowPosition({ x: quickConnect.x + 20, y: quickConnect.y })
    const id       = `${type}-${Date.now()}`
    const data     = clone
      ? { ...quickConnect.sourceNode.data }
      : buildNodeData(type, variant)
    const style    = buildNodeStyle(type)
    const newNode: Node = {
      id, type, position, data,
      zIndex: type === 'lane' ? -1 : 1,
      ...(style && { style }),
    }
    setNodes((nds) => [...nds, newNode])
    setEdges((eds) => addEdge({
      id: `e-${quickConnect.sourceNode.id}-${id}`,
      source: quickConnect.sourceNode.id, target: id,
      type: 'editable',
      markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: '#5B6EF5' },
      data: { edgeType: 'smoothstep', lineStyle: 'solid', color: '#5B6EF5', strokeWidth: 1.5 },
    }, eds))
    setQuickConnect(null)
  }, [quickConnect, screenToFlowPosition, setNodes, setEdges])

  // ── Export ────────────────────────────────────────────────────────────────
  const exportAsJson = useCallback(() => {
    const data = JSON.stringify({ nodes, edges }, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url  = URL.createObjectURL(blob)
    const a    = Object.assign(document.createElement('a'), { href: url, download: 'board.json' })
    a.click(); URL.revokeObjectURL(url)
  }, [nodes, edges])

  const exportAsPng = useCallback(async () => {
    const el = flowWrapperRef.current?.querySelector('.react-flow__renderer') as HTMLElement | null
    if (!el) return
    setExporting(true)
    try {
      const url = await toPng(el, { backgroundColor: '#f1f5f9', pixelRatio: 2 })
      const a   = Object.assign(document.createElement('a'), { href: url, download: 'board.png' })
      a.click()
    } finally { setExporting(false) }
  }, [])

  return (
    <div ref={flowWrapperRef} style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
      <ReactFlow
        nodes={nodes} edges={edges}
        onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
        onConnect={onConnect} onReconnect={onReconnect}
        nodeTypes={nodeTypes} edgeTypes={edgeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        connectionMode={ConnectionMode.Loose}
        defaultViewport={{ x: 340, y: 50, zoom: 0.88 }}
        minZoom={0.1} maxZoom={3}
        style={{ background: '#f1f5f9' }}
        deleteKeyCode="Delete"
        selectionKeyCode="Shift"
        multiSelectionKeyCode="Shift"
        connectionRadius={40}
        snapGrid={[8, 8]} snapToGrid
        panOnScroll panOnDrag elevateNodesOnSelect
        proOptions={{ hideAttribution: true }}
        onNodeContextMenu={onNodeContextMenu}
        onPaneContextMenu={onPaneContextMenu}
        onPaneClick={() => { setCtxMenu(null); setQuickConnect(null) }}
        onConnectStart={onConnectStart}
        onConnectEnd={onConnectEnd}
      >
        <Background color="#cbd5e1" gap={24} size={1} variant={BackgroundVariant.Dots} />
        <Controls position="bottom-right" style={{ bottom: '20px', right: '20px' }} />
        {showMinimap && (
          <MiniMap
            position="bottom-left"
            style={{ bottom: '60px', left: '20px', borderRadius: '10px' }}
            nodeStrokeColor="#94a3b8" nodeColor="#e2e8f0"
            maskColor="rgba(241,245,249,0.75)"
          />
        )}
      </ReactFlow>

      <Dock onAdd={addNode} />

      {/* Bottom-left controls */}
      <div style={{ position: 'absolute', bottom: '20px', left: '20px', zIndex: 10, display: 'flex', gap: '6px' }}>
        <CanvasBtn
          onClick={() => setShowMinimap((v) => !v)}
          title={showMinimap ? 'Ocultar minimap' : 'Mostrar minimap'}
          active={showMinimap}
        >
          <Map size={13} />
        </CanvasBtn>

        <CanvasBtn
          onClick={handleAutoAlign}
          title="Auto-organizar por faixa (Ctrl+Shift+A)"
          active={aligning}
          disabled={aligning}
        >
          <LayoutGrid size={13} style={{ transition: 'transform 0.3s', transform: aligning ? 'rotate(90deg)' : 'none' }} />
        </CanvasBtn>

        <CanvasBtn onClick={exportAsJson} title="Exportar como JSON" disabled={false}>
          <FileJson size={13} />
        </CanvasBtn>

        <CanvasBtn onClick={exportAsPng} title="Exportar como PNG" disabled={exporting}>
          <Image size={13} />
        </CanvasBtn>
      </div>

      {ctxMenu && (
        <ContextMenu x={ctxMenu.x} y={ctxMenu.y} items={ctxMenu.items} onClose={() => setCtxMenu(null)} />
      )}

      {quickConnect && (
        <QuickConnectMenu
          x={quickConnect.x} y={quickConnect.y}
          sourceNode={quickConnect.sourceNode}
          onSelect={handleQuickConnectSelect}
          onClose={() => setQuickConnect(null)}
        />
      )}
    </div>
  )
}

// ─── Small canvas button ──────────────────────────────────────────────────────
function CanvasBtn({ onClick, title, active, disabled, children }: {
  onClick: () => void; title: string; active?: boolean; disabled?: boolean; children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      style={{
        width: '28px', height: '28px',
        background: active ? '#5B6EF5' : '#ffffff',
        border: `1px solid ${active ? '#5B6EF5' : '#e2e8f0'}`,
        borderRadius: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: disabled ? 'wait' : 'pointer',
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        color: active ? '#ffffff' : '#64748b',
        transition: 'background 0.15s, border-color 0.15s, color 0.15s',
      }}
      onMouseEnter={(e) => { if (!active && !disabled) e.currentTarget.style.background = '#f1f5f9' }}
      onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = '#ffffff' }}
    >
      {children}
    </button>
  )
}

// ─── Template Picker ──────────────────────────────────────────────────────────
function TemplatePicker({ onSelect, onCancel }: {
  onSelect: (id: TemplateId, name: string) => void
  onCancel: () => void
}) {
  const [selected, setSelected] = useState<TemplateId>('onboarding')
  const [name, setName]         = useState(TEMPLATES[0].name)

  useEffect(() => {
    const t = TEMPLATES.find((t) => t.id === selected)
    if (t) setName(t.name)
  }, [selected])

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onCancel])

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px',
      }}
      onClick={onCancel}
    >
      <div onClick={(e) => e.stopPropagation()} style={{
        width: '100%', maxWidth: '540px', background: '#ffffff',
        borderRadius: '18px', padding: '28px',
        boxShadow: '0 24px 80px rgba(0,0,0,0.18), 0 4px 16px rgba(0,0,0,0.08)',
        fontFamily: "'DM Sans', sans-serif",
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0f172a', margin: 0 }}>Novo Board</h2>
            <p style={{ fontSize: '13px', color: '#64748b', margin: '3px 0 0' }}>Escolha um template para começar</p>
          </div>
          <button onClick={onCancel} style={{
            width: '32px', height: '32px', border: '1px solid #e2e8f0', borderRadius: '8px',
            background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#fee2e2'; e.currentTarget.style.color = '#ef4444' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#94a3b8' }}>
            <X size={15} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
          {TEMPLATES.map((t) => {
            const active = selected === t.id
            const Icon   = getIcon(t.iconName)
            return (
              <button key={t.id} onClick={() => setSelected(t.id)} style={{
                display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '8px',
                padding: '14px',
                background: active ? `${t.color}0f` : '#f8fafc',
                border: `1.5px solid ${active ? t.color : '#e2e8f0'}`,
                borderRadius: '12px', cursor: 'pointer', textAlign: 'left',
                transition: 'border-color 0.12s, background 0.12s',
              }}
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = '#f1f5f9' }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = '#f8fafc' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '9px', background: `${t.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={18} color={t.color} />
                </div>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', lineHeight: 1.3 }}>{t.name}</span>
                <span style={{ fontSize: '11px', color: '#64748b', lineHeight: 1.4 }}>{t.description}</span>
              </button>
            )
          })}
        </div>

        <div style={{ marginBottom: '18px' }}>
          <label htmlFor="board-name" style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>
            Nome do board
          </label>
          <input
            id="board-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) onSelect(selected, name.trim()) }}
            placeholder="Ex: Jornada de Renovação"
            style={{
              width: '100%', padding: '9px 12px',
              border: '1.5px solid #e2e8f0', borderRadius: '9px',
              outline: 'none', fontSize: '14px', color: '#0f172a',
              fontFamily: 'inherit', background: '#fafafa', boxSizing: 'border-box',
              transition: 'border-color 0.15s',
            }}
            onFocus={(e) => (e.target.style.borderColor = '#5B6EF5')}
            onBlur={(e) => (e.target.style.borderColor = '#e2e8f0')}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button onClick={onCancel} style={{
            padding: '9px 18px', border: '1px solid #e2e8f0', borderRadius: '9px',
            background: 'transparent', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: '#475569',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
            Cancelar
          </button>
          <button
            onClick={() => name.trim() && onSelect(selected, name.trim())}
            disabled={!name.trim()}
            style={{
              padding: '9px 20px', border: 'none', borderRadius: '9px',
              background: name.trim() ? '#5B6EF5' : '#e2e8f0',
              color: name.trim() ? 'white' : '#94a3b8',
              cursor: name.trim() ? 'pointer' : 'default',
              fontSize: '13px', fontWeight: 600,
              display: 'flex', alignItems: 'center', gap: '6px',
            }}
            onMouseEnter={(e) => { if (name.trim()) e.currentTarget.style.background = '#4356E8' }}
            onMouseLeave={(e) => { if (name.trim()) e.currentTarget.style.background = '#5B6EF5' }}>
            <LayoutTemplate size={13} />
            Criar Board
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Board Dropdown ───────────────────────────────────────────────────────────
function BoardDropdown({
  boards, currentId, onSwitch, onNew, onDelete, onRenameBoard, onClose,
}: {
  boards: Board[]; currentId: string
  onSwitch: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  onRenameBoard: (id: string, name: string) => void
  onClose: () => void
}) {
  const ref            = useRef<HTMLDivElement>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [editingId, setEditingId]         = useState<string | null>(null)
  const [editDraft, setEditDraft]         = useState('')

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as globalThis.Node)) onClose() }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [onClose])

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div ref={ref} style={{
      position: 'absolute', top: '42px', left: 0, zIndex: 1000,
      width: '260px', background: '#ffffff',
      border: '1px solid #e2e8f0', borderRadius: '12px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)',
      overflow: 'hidden', fontFamily: "'DM Sans', sans-serif",
    }}>
      <div style={{ maxHeight: '260px', overflowY: 'auto', padding: '6px' }}>
        {boards.length === 0 && (
          <p style={{ fontSize: '12px', color: '#94a3b8', padding: '10px', margin: 0 }}>Nenhum board encontrado</p>
        )}
        {boards.map((b) => {
          const isCurrent  = b.id === currentId
          const isConfirm  = confirmDelete === b.id
          const isEditing  = editingId === b.id

          return (
            <div key={b.id} style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '6px 8px', borderRadius: '8px',
              background: isCurrent ? 'rgba(91,110,245,0.08)' : 'transparent',
              cursor: isCurrent ? 'default' : 'pointer',
              transition: 'background 0.1s',
            }}
            onMouseEnter={(e) => { if (!isCurrent) e.currentTarget.style.background = '#f8fafc' }}
            onMouseLeave={(e) => { if (!isCurrent) e.currentTarget.style.background = 'transparent' }}>
              {/* Current indicator */}
              <div style={{ width: '16px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {isCurrent && <Check size={12} color="#5B6EF5" strokeWidth={2.5} />}
              </div>

              {/* Name / edit input */}
              {isEditing ? (
                <input
                  autoFocus
                  value={editDraft}
                  onChange={(e) => setEditDraft(e.target.value)}
                  onBlur={() => { if (editDraft.trim()) onRenameBoard(b.id, editDraft.trim()); setEditingId(null) }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { if (editDraft.trim()) onRenameBoard(b.id, editDraft.trim()); setEditingId(null) }
                    if (e.key === 'Escape') setEditingId(null)
                    e.stopPropagation()
                  }}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    flex: 1, fontSize: '13px', fontWeight: 500, color: '#0f172a',
                    border: 'none', borderBottom: '1.5px solid #5B6EF5',
                    outline: 'none', background: 'transparent', fontFamily: 'inherit', padding: '1px 2px',
                  }}
                />
              ) : (
                <span
                  onClick={() => { if (!isCurrent) { onSwitch(b.id); onClose() } }}
                  style={{ flex: 1, fontSize: '13px', color: isCurrent ? '#5B6EF5' : '#334155', fontWeight: isCurrent ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  {b.name}
                </span>
              )}

              {/* Rename */}
              {!isEditing && !isConfirm && (
                <button
                  onClick={(e) => { e.stopPropagation(); setEditDraft(b.name); setEditingId(b.id) }}
                  title="Renomear"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', borderRadius: '4px', color: 'transparent', display: 'flex', flexShrink: 0 }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#64748b')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'transparent')}
                >
                  <Pencil size={11} />
                </button>
              )}

              {/* Delete */}
              {isConfirm ? (
                <div style={{ display: 'flex', gap: '3px' }}>
                  <button onClick={(e) => { e.stopPropagation(); onDelete(b.id); setConfirmDelete(null); onClose() }}
                    style={{ fontSize: '10px', fontWeight: 700, color: '#ef4444', background: '#fee2e2', border: 'none', borderRadius: '4px', padding: '2px 5px', cursor: 'pointer' }}>
                    Sim
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); setConfirmDelete(null) }}
                    style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', background: '#f1f5f9', border: 'none', borderRadius: '4px', padding: '2px 5px', cursor: 'pointer' }}>
                    Não
                  </button>
                </div>
              ) : (
                !isEditing && (
                  <button onClick={(e) => { e.stopPropagation(); setConfirmDelete(b.id) }}
                    title="Excluir"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', borderRadius: '4px', color: 'transparent', display: 'flex', flexShrink: 0 }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = 'transparent')}>
                    <Trash2 size={12} />
                  </button>
                )
              )}
            </div>
          )
        })}
      </div>

      <div style={{ borderTop: '1px solid #e2e8f0', padding: '6px' }}>
        <button onClick={() => { onNew(); onClose() }} style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: '8px',
          padding: '8px', borderRadius: '8px', background: 'transparent',
          border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: '#5B6EF5',
          transition: 'background 0.1s',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(91,110,245,0.07)')}
        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
          <Plus size={13} />
          Novo Board
        </button>
      </div>
    </div>
  )
}

// ─── Shortcuts Tooltip ────────────────────────────────────────────────────────
const SHORTCUTS = [
  { key: 'Ctrl+Z',       label: 'Desfazer' },
  { key: 'Ctrl+Y',       label: 'Refazer' },
  { key: 'Ctrl+A',       label: 'Selecionar tudo' },
  { key: 'Ctrl+C',       label: 'Copiar' },
  { key: 'Ctrl+X',       label: 'Recortar' },
  { key: 'Ctrl+V',       label: 'Colar' },
  { key: 'Ctrl+D',       label: 'Duplicar seleção' },
  { key: 'Ctrl+Shift+A', label: 'Auto-organizar' },
  { key: 'Delete',       label: 'Excluir seleção' },
  { key: 'Scroll',       label: 'Pan / Zoom' },
]

function ShortcutsTooltip() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as globalThis.Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen((v) => !v)}
        title="Atalhos de teclado"
        aria-label="Atalhos de teclado"
        style={{
          display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 10px',
          background: 'none', border: '1px solid #e2e8f0', borderRadius: '8px',
          cursor: 'pointer', fontSize: '12px', fontWeight: 500, color: '#334155',
          transition: 'background 0.12s, border-color 0.12s',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#cbd5e1' }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.borderColor = '#e2e8f0' }}
      >
        <Keyboard size={12} color="#64748b" />
        Atalhos
      </button>

      {open && (
        <div style={{
          position: 'absolute', top: '38px', right: 0, zIndex: 1000,
          width: '220px', background: '#ffffff', border: '1px solid #e2e8f0',
          borderRadius: '12px', padding: '10px 12px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
          fontFamily: "'DM Sans', sans-serif",
        }}>
          <p style={{ fontSize: '9px', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '0 0 8px' }}>
            Atalhos de teclado
          </p>
          {SHORTCUTS.map(({ key, label }) => (
            <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
              <span style={{ fontSize: '12px', color: '#475569' }}>{label}</span>
              <kbd style={{
                fontSize: '10px', fontWeight: 600, color: '#334155',
                background: '#f1f5f9', border: '1px solid #e2e8f0',
                borderRadius: '4px', padding: '2px 6px', fontFamily: 'inherit',
              }}>{key}</kbd>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Header ───────────────────────────────────────────────────────────────────
function Header({
  boardName, saveStatus, onRename,
  boards, currentBoardId, onSwitchBoard, onNewBoard, onDeleteBoard, onRenameBoard,
}: {
  boardName: string; saveStatus: SaveStatus; onRename: (name: string) => void
  boards: Board[]; currentBoardId: string
  onSwitchBoard: (id: string) => void
  onNewBoard: () => void
  onDeleteBoard: (id: string) => void
  onRenameBoard: (id: string, name: string) => void
}) {
  const [editing, setEditing]         = useState(false)
  const [draft, setDraft]             = useState(boardName)
  const [showDropdown, setShowDropdown] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { setDraft(boardName) }, [boardName])
  useEffect(() => { if (editing) setTimeout(() => inputRef.current?.focus(), 50) }, [editing])

  const commit = () => {
    const val = draft.trim() || boardName
    setDraft(val); onRename(val); setEditing(false)
  }

  return (
    <header style={{
      height: '52px', background: '#ffffff', borderBottom: '1px solid #e2e8f0',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 20px', flexShrink: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {/* Logo */}
        <div style={{ width: '26px', height: '26px', borderRadius: '7px', background: '#5B6EF5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
            <rect x="1" y="1" width="6" height="6" rx="1.5" fill="white" />
            <rect x="9" y="1" width="6" height="6" rx="1.5" fill="white" opacity="0.7" />
            <rect x="1" y="9" width="6" height="6" rx="1.5" fill="white" opacity="0.7" />
            <rect x="9" y="9" width="6" height="6" rx="1.5" fill="white" opacity="0.4" />
          </svg>
        </div>

        {/* Board name + dropdown */}
        <div style={{ position: 'relative' }}>
          {editing ? (
            <input ref={inputRef} value={draft} onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { setDraft(boardName); setEditing(false) } }}
              aria-label="Nome do board"
              style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a', border: 'none', borderBottom: '1.5px solid #5B6EF5', outline: 'none', background: 'transparent', fontFamily: 'inherit', padding: '2px 4px', minWidth: '160px' }}
            />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
              <button onClick={() => setEditing(true)} title="Renomear" style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 5px', borderRadius: '6px', transition: 'background 0.12s' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}>
                <span style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a' }}>{boardName}</span>
                <Pencil size={11} color="#94a3b8" />
              </button>
              <button onClick={() => setShowDropdown((v) => !v)} title="Meus boards" style={{ display: 'flex', alignItems: 'center', padding: '4px 3px', background: 'none', border: 'none', cursor: 'pointer', borderRadius: '5px', color: '#94a3b8', transition: 'background 0.12s' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}>
                <ChevronDown size={14} style={{ transform: showDropdown ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
              </button>
            </div>
          )}

          {showDropdown && (
            <BoardDropdown
              boards={boards} currentId={currentBoardId}
              onSwitch={onSwitchBoard} onNew={onNewBoard}
              onDelete={onDeleteBoard} onRenameBoard={onRenameBoard}
              onClose={() => setShowDropdown(false)}
            />
          )}
        </div>

        <SaveBadge status={saveStatus} />
      </div>

      {/* Right side: shortcuts help + copy link */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <ShortcutsTooltip />

        <button
          title="Copiar link do board"
          onClick={() => {
            navigator.clipboard.writeText(window.location.href).catch(() => {})
          }}
          style={{
            display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 14px',
            background: '#5B6EF5', border: 'none', borderRadius: '8px',
            color: 'white', fontSize: '12px', fontWeight: 600, cursor: 'pointer', transition: 'background 0.12s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = '#4356E8')}
          onMouseLeave={(e) => (e.currentTarget.style.background = '#5B6EF5')}
        >
          <Link2 size={12} />
          Copiar link
        </button>
      </div>
    </header>
  )
}

function SaveBadge({ status }: { status: SaveStatus }) {
  if (status === 'idle') return null
  const config = {
    saving: { icon: <Loader2 size={11} style={{ animation: 'spin 1s linear infinite' }} />, text: 'Salvando...', color: '#64748b' },
    saved:  { icon: <CheckCircle2 size={11} />, text: 'Salvo', color: '#10b981' },
    error:  { icon: <AlertCircle size={11} />, text: 'Erro ao salvar', color: '#ef4444' },
  }[status]

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 500, color: config.color,
      padding: '2px 8px', borderRadius: '20px',
      background: status === 'error' ? '#fee2e2' : status === 'saved' ? '#f0fdf4' : '#f8fafc',
      border: `1px solid ${status === 'error' ? '#fecaca' : status === 'saved' ? '#bbf7d0' : '#e2e8f0'}`,
      transition: 'all 0.2s',
    }}>
      {config.icon}
      {config.text}
    </div>
  )
}

// ─── Loading screen ───────────────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', background: '#f1f5f9', fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#5B6EF5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="20" height="20" viewBox="0 0 16 16" fill="none">
          <rect x="1" y="1" width="6" height="6" rx="1.5" fill="white" />
          <rect x="9" y="1" width="6" height="6" rx="1.5" fill="white" opacity="0.7" />
          <rect x="1" y="9" width="6" height="6" rx="1.5" fill="white" opacity="0.7" />
          <rect x="9" y="9" width="6" height="6" rx="1.5" fill="white" opacity="0.4" />
        </svg>
      </div>
      <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>Carregando board...</p>
    </div>
  )
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [boardId, setBoardId]         = useState<string | null>(null)
  const [boardName, setBoardName]     = useState('Jornada de Onboarding')
  const [saveStatus, setSaveStatus]   = useState<SaveStatus>('idle')
  const [seedNodes, setSeedNodes]     = useState<Node[]>(initialNodes)
  const [seedEdges, setSeedEdges]     = useState<Edge[]>(initialEdges)
  const [boards, setBoards]           = useState<Board[]>([])
  const [showTemplatePicker, setShowTemplatePicker] = useState(false)
  const [switchingBoard, setSwitchingBoard]         = useState(false)

  const refreshBoards = useCallback(async () => {
    try { setBoards(await listBoards()) } catch { /* non-critical */ }
  }, [])

  useEffect(() => {
    loadOrCreateBoard(initialNodes, initialEdges)
      .then((board) => {
        setBoardId(board.id); setBoardName(board.name)
        if (board.nodes.length > 0 || board.edges.length > 0) {
          setSeedNodes(board.nodes); setSeedEdges(board.edges)
        }
        refreshBoards()
      })
      .catch(() => setBoardId('offline'))
  }, [])

  const handleRename = useCallback(async (name: string) => {
    setBoardName(name)
    setBoards((prev) => prev.map((b) => b.id === boardId ? { ...b, name } : b))
    if (boardId && boardId !== 'offline') await renameBoard(boardId, name).catch(() => {})
  }, [boardId])

  const handleRenameBoard = useCallback(async (id: string, name: string) => {
    setBoards((prev) => prev.map((b) => b.id === id ? { ...b, name } : b))
    if (id === boardId) setBoardName(name)
    await renameBoard(id, name).catch(() => {})
  }, [boardId])

  const handleSwitchBoard = useCallback(async (id: string) => {
    if (id === boardId) return
    setSwitchingBoard(true)
    try {
      const board = await loadBoard(id)
      if (!board) return
      localStorage.setItem('morph_board_id', id)
      setSeedNodes(board.nodes.length ? board.nodes : [])
      setSeedEdges(board.edges.length ? board.edges : [])
      setBoardName(board.name)
      setBoardId(id)
    } finally { setSwitchingBoard(false) }
  }, [boardId])

  const handleNewBoard = useCallback(async (templateId: TemplateId, name: string) => {
    setShowTemplatePicker(false); setSwitchingBoard(true)
    try {
      const { nodes, edges } = getTemplateData(templateId)
      const board = await createBoard(name, nodes, edges)
      setSeedNodes(nodes); setSeedEdges(edges)
      setBoardName(board.name); setBoardId(board.id)
      await refreshBoards()
    } finally { setSwitchingBoard(false) }
  }, [refreshBoards])

  const handleDeleteBoard = useCallback(async (id: string) => {
    await deleteBoard(id).catch(() => {})
    const remaining = boards.filter((b) => b.id !== id)
    setBoards(remaining)
    if (id === boardId) {
      if (remaining.length > 0) {
        await handleSwitchBoard(remaining[0].id)
      } else {
        const board = await createBoard('Novo Board', [], [])
        setSeedNodes([]); setSeedEdges([])
        setBoardName(board.name); setBoardId(board.id)
        await refreshBoards()
      }
    }
  }, [boardId, boards, handleSwitchBoard, refreshBoards])

  if (!boardId || switchingBoard) return <LoadingScreen />

  return (
    <div style={{ height: '100vh', overflow: 'hidden', background: '#f1f5f9', display: 'flex', flexDirection: 'column' }}>
      <Header
        boardName={boardName} saveStatus={saveStatus} onRename={handleRename}
        boards={boards} currentBoardId={boardId}
        onSwitchBoard={handleSwitchBoard} onNewBoard={() => setShowTemplatePicker(true)}
        onDeleteBoard={handleDeleteBoard} onRenameBoard={handleRenameBoard}
      />
      <ReactFlowProvider>
        <FlowCanvas
          key={boardId}
          boardId={boardId}
          initialBoardNodes={seedNodes}
          initialBoardEdges={seedEdges}
          onSaveStatus={setSaveStatus}
        />
      </ReactFlowProvider>

      {showTemplatePicker && (
        <TemplatePicker
          onSelect={handleNewBoard}
          onCancel={() => setShowTemplatePicker(false)}
        />
      )}
    </div>
  )
}
