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
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { Share2, Users, ChevronDown, Map, CheckCircle2, Loader2, AlertCircle, Pencil } from 'lucide-react'

import { StepNode } from './components/StepNode'
import { EmotionNode } from './components/EmotionNode'
import { TouchpointNode } from './components/TouchpointNode'
import { StickyNode } from './components/StickyNode'
import { LaneNode } from './components/LaneNode'
import { ShapeNode } from './components/ShapeNode'
import { TextNode } from './components/TextNode'
import { ArrowNode } from './components/ArrowNode'
import { Dock } from './components/Dock'
import { EditableEdge } from './components/EditableEdge'
import { initialNodes, initialEdges } from './lib/initialData'
import { loadOrCreateBoard, saveBoard, renameBoard } from './lib/supabase'

// ─── Node types ───────────────────────────────────────────────────────────────
const nodeTypes: NodeTypes = {
  step: StepNode,
  emotion: EmotionNode,
  touchpoint: TouchpointNode,
  sticky: StickyNode,
  lane: LaneNode,
  shape: ShapeNode,
  text: TextNode,
  arrow: ArrowNode,
}

// ─── Default node data per type ───────────────────────────────────────────────
function buildNodeData(type: string, variant?: string): Record<string, unknown> {
  switch (type) {
    case 'step':       return { title: 'Nova Etapa', description: 'Descrição da etapa', icon: '⭐' }
    case 'emotion':    return { iconName: 'Meh', label: 'Neutro', value: 3 }
    case 'touchpoint': return { label: 'Canal', iconName: 'Smartphone', color: '#5B6EF5' }
    case 'sticky':     return { text: 'Duplo clique para editar...', color: '#fef08a' }
    case 'shape':      return { variant: variant ?? 'rect', color: '#5B6EF5', label: '' }
    case 'text':       return { text: 'Duplo clique para editar', color: '#0f172a', fontSize: 14 }
    case 'arrow':      return { color: '#5B6EF5', direction: 'right' }
    default:           return {}
  }
}

function buildNodeStyle(type: string): React.CSSProperties | undefined {
  if (type === 'shape')  return { width: 120, height: 80 }
  if (type === 'text')   return { width: 180, height: 60 }
  if (type === 'arrow')  return { width: 140, height: 36 }
  if (type === 'sticky') return { width: 155, height: 155 }
  return undefined
}

// ─── Edge types ───────────────────────────────────────────────────────────────
const edgeTypes: EdgeTypes = {
  editable: EditableEdge,
}

const defaultEdgeOptions = {
  type: 'editable',
  reconnectable: true,
  markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: '#94a3b8' },
  data: { edgeType: 'smoothstep', lineStyle: 'solid', color: '#94a3b8', strokeWidth: 1.5 },
}

// ─── Save status type ─────────────────────────────────────────────────────────
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

// ─── Flow canvas ──────────────────────────────────────────────────────────────
function FlowCanvas({
  boardId,
  initialBoardNodes,
  initialBoardEdges,
  onSaveStatus,
}: {
  boardId: string
  initialBoardNodes: Node[]
  initialBoardEdges: Edge[]
  onSaveStatus: (s: SaveStatus) => void
}) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialBoardNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialBoardEdges)
  const [showMinimap, setShowMinimap] = useState(false)
  const { screenToFlowPosition } = useReactFlow()

  const saveTimer = useRef<ReturnType<typeof setTimeout>>()
  const isFirstRender = useRef(true)

  // ── Auto-save with 1.5s debounce
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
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

  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) =>
      setEdges((eds) => reconnectEdge(oldEdge, newConnection, eds)),
    [setEdges]
  )

  const onConnect = useCallback(
    (connection: Connection) =>
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: 'editable',
            markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: '#5B6EF5' },
            data: { edgeType: 'smoothstep', lineStyle: 'solid', color: '#5B6EF5', strokeWidth: 1.5 },
          },
          eds
        )
      ),
    [setEdges]
  )

  const addNode = useCallback(
    (type: string, variant?: string) => {
      const position = screenToFlowPosition({
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
      })
      const style = buildNodeStyle(type)
      const newNode: Node = {
        id: `${type}-${Date.now()}`,
        type,
        position,
        data: buildNodeData(type, variant),
        zIndex: 1,
        ...(style && { style }),
      }
      setNodes((nds) => [...nds, newNode])
    },
    [screenToFlowPosition, setNodes]
  )

  return (
    <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onReconnect={onReconnect}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        connectionMode={ConnectionMode.Loose}
        defaultViewport={{ x: 340, y: 50, zoom: 0.88 }}
        minZoom={0.1}
        maxZoom={3}
        style={{ background: '#f1f5f9' }}
        deleteKeyCode="Delete"
        selectionKeyCode="Shift"
        multiSelectionKeyCode="Shift"
        connectionRadius={40}
        snapGrid={[8, 8]}
        snapToGrid
        panOnScroll
        panOnDrag
        elevateNodesOnSelect
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#cbd5e1" gap={24} size={1} variant={BackgroundVariant.Dots} />
        <Controls position="bottom-right" style={{ bottom: '20px', right: '20px' }} />

        {showMinimap && (
          <MiniMap
            position="bottom-left"
            style={{ bottom: '60px', left: '20px', borderRadius: '10px' }}
            nodeStrokeColor="#94a3b8"
            nodeColor="#e2e8f0"
            maskColor="rgba(241,245,249,0.75)"
          />
        )}
      </ReactFlow>

      <Dock onAdd={addNode} />

      {/* Minimap toggle — bottom left */}
      <button
        onClick={() => setShowMinimap((v) => !v)}
        title={showMinimap ? 'Ocultar mapa' : 'Mostrar mapa'}
        style={{
          position: 'absolute', bottom: '20px', left: '20px', zIndex: 10,
          width: '28px', height: '28px',
          background: showMinimap ? '#5B6EF5' : '#ffffff',
          border: `1px solid ${showMinimap ? '#5B6EF5' : '#e2e8f0'}`,
          borderRadius: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
          transition: 'background 0.15s, border-color 0.15s',
        }}
        onMouseEnter={(e) => { if (!showMinimap) e.currentTarget.style.background = '#f1f5f9' }}
        onMouseLeave={(e) => { if (!showMinimap) e.currentTarget.style.background = '#ffffff' }}
      >
        <Map size={13} color={showMinimap ? '#ffffff' : '#64748b'} />
      </button>
    </div>
  )
}

// ─── Header ───────────────────────────────────────────────────────────────────
function Header({
  boardName,
  saveStatus,
  onRename,
}: {
  boardName: string
  saveStatus: SaveStatus
  onRename: (name: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(boardName)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { setDraft(boardName) }, [boardName])
  useEffect(() => { if (editing) setTimeout(() => inputRef.current?.focus(), 50) }, [editing])

  const commit = () => {
    const val = draft.trim() || boardName
    setDraft(val)
    onRename(val)
    setEditing(false)
  }

  return (
    <header
      style={{
        height: '52px', background: '#ffffff', borderBottom: '1px solid #e2e8f0',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 20px', flexShrink: 0,
      }}
    >
      {/* Logo + project name */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{
          width: '26px', height: '26px', borderRadius: '7px', background: '#5B6EF5',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
            <rect x="1" y="1" width="6" height="6" rx="1.5" fill="white" />
            <rect x="9" y="1" width="6" height="6" rx="1.5" fill="white" opacity="0.7" />
            <rect x="1" y="9" width="6" height="6" rx="1.5" fill="white" opacity="0.7" />
            <rect x="9" y="9" width="6" height="6" rx="1.5" fill="white" opacity="0.4" />
          </svg>
        </div>

        {/* Editable board name */}
        {editing ? (
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { setDraft(boardName); setEditing(false) } }}
            aria-label="Nome do board"
            style={{
              fontSize: '14px', fontWeight: 600, color: '#0f172a',
              border: 'none', borderBottom: '1.5px solid #5B6EF5',
              outline: 'none', background: 'transparent',
              fontFamily: 'inherit', padding: '2px 4px', minWidth: '160px',
            }}
          />
        ) : (
          <button
            onClick={() => setEditing(true)}
            title="Clique para renomear"
            style={{
              display: 'flex', alignItems: 'center', gap: '5px',
              background: 'none', border: 'none', cursor: 'pointer',
              padding: '4px 6px', borderRadius: '6px', transition: 'background 0.12s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
          >
            <span style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a' }}>
              {boardName}
            </span>
            <Pencil size={11} color="#94a3b8" />
            <ChevronDown size={13} color="#94a3b8" />
          </button>
        )}

        {/* Save status badge */}
        <SaveBadge status={saveStatus} />
      </div>

      {/* Avatars + share */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button
          style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            padding: '5px 10px', background: 'none',
            border: '1px solid #e2e8f0', borderRadius: '8px',
            cursor: 'pointer', fontSize: '12px', fontWeight: 500, color: '#334155',
            transition: 'background 0.12s, border-color 0.12s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#cbd5e1' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.borderColor = '#e2e8f0' }}
        >
          <Users size={12} color="#64748b" />
          <div style={{ display: 'flex' }}>
            {[{ letter: 'A', color: '#5B6EF5' }, { letter: 'B', color: '#0ea5e9' }, { letter: 'C', color: '#10b981' }]
              .map(({ letter, color }, i) => (
                <div key={i} style={{
                  width: '20px', height: '20px', borderRadius: '50%',
                  background: color, border: '2px solid #ffffff',
                  marginLeft: i === 0 ? '2px' : '-6px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '9px', fontWeight: 700, color: 'white',
                }}>
                  {letter}
                </div>
              ))}
          </div>
        </button>

        <button
          style={{
            display: 'flex', alignItems: 'center', gap: '5px',
            padding: '6px 14px', background: '#5B6EF5',
            border: 'none', borderRadius: '8px',
            color: 'white', fontSize: '12px', fontWeight: 600,
            cursor: 'pointer', transition: 'background 0.12s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = '#4356E8')}
          onMouseLeave={(e) => (e.currentTarget.style.background = '#5B6EF5')}
        >
          <Share2 size={12} />
          Compartilhar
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
      display: 'flex', alignItems: 'center', gap: '4px',
      fontSize: '11px', fontWeight: 500, color: config.color,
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

// ─── Loading screen ────────────────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div style={{
      height: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: '12px',
      background: '#f1f5f9', fontFamily: "'DM Sans', sans-serif",
    }}>
      <div style={{
        width: '40px', height: '40px', borderRadius: '10px', background: '#5B6EF5',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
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
  const [boardId, setBoardId]     = useState<string | null>(null)
  const [boardName, setBoardName] = useState('Jornada de Onboarding')
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [seedNodes, setSeedNodes] = useState<Node[]>(initialNodes)
  const [seedEdges, setSeedEdges] = useState<Edge[]>(initialEdges)

  useEffect(() => {
    loadOrCreateBoard(initialNodes, initialEdges)
      .then((board) => {
        setBoardId(board.id)
        setBoardName(board.name)
        // If board already has data, use it; otherwise keep initialNodes/Edges
        if (board.nodes.length > 0 || board.edges.length > 0) {
          setSeedNodes(board.nodes)
          setSeedEdges(board.edges)
        }
      })
      .catch(() => {
        // Fallback: work offline with initial data
        setBoardId('offline')
      })
  }, [])

  const handleRename = useCallback(async (name: string) => {
    setBoardName(name)
    if (boardId && boardId !== 'offline') {
      await renameBoard(boardId, name).catch(() => {})
    }
  }, [boardId])

  if (!boardId) return <LoadingScreen />

  return (
    <div style={{ height: '100vh', overflow: 'hidden', background: '#f1f5f9', display: 'flex', flexDirection: 'column' }}>
      <Header boardName={boardName} saveStatus={saveStatus} onRename={handleRename} />
      <ReactFlowProvider>
        <FlowCanvas
          boardId={boardId}
          initialBoardNodes={seedNodes}
          initialBoardEdges={seedEdges}
          onSaveStatus={setSaveStatus}
        />
      </ReactFlowProvider>
    </div>
  )
}
