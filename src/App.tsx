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

import {
  Share2, Users, ChevronDown, Map, CheckCircle2, Loader2, AlertCircle,
  Pencil, Plus, Trash2, LayoutTemplate, X, Check,
} from 'lucide-react'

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
import {
  loadOrCreateBoard, saveBoard, renameBoard, listBoards, createBoard, deleteBoard, loadBoard,
  type Board,
} from './lib/supabase'
import { TEMPLATES, TEMPLATE_BLANK, TEMPLATE_FUNIL, TEMPLATE_SUPORTE, type TemplateId } from './lib/templates'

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
    case 'step':       return { title: 'Nova Etapa', description: 'Descrição da etapa', icon: 'Flag' }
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
const edgeTypes: EdgeTypes = { editable: EditableEdge }

const defaultEdgeOptions = {
  type: 'editable',
  reconnectable: true,
  markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: '#94a3b8' },
  data: { edgeType: 'smoothstep', lineStyle: 'solid', color: '#94a3b8', strokeWidth: 1.5 },
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

// ─── Template nodes resolver ──────────────────────────────────────────────────
function getTemplateData(id: TemplateId): { nodes: Node[]; edges: Edge[] } {
  if (id === 'funil')    return TEMPLATE_FUNIL
  if (id === 'suporte')  return TEMPLATE_SUPORTE
  if (id === 'blank')    return TEMPLATE_BLANK
  return { nodes: initialNodes, edges: initialEdges }
}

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

  // Auto-save with 1.5s debounce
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
      const position = screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 })
      const newNode: Node = {
        id: `${type}-${Date.now()}`,
        type,
        position,
        data: buildNodeData(type, variant),
        zIndex: 1,
        ...(buildNodeStyle(type) && { style: buildNodeStyle(type) }),
      }
      setNodes((nds) => [...nds, newNode])
    },
    [screenToFlowPosition, setNodes]
  )

  return (
    <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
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
      {/* Minimap toggle */}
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

// ─── Template Picker ──────────────────────────────────────────────────────────
function TemplatePicker({
  onSelect,
  onCancel,
}: {
  onSelect: (id: TemplateId, name: string) => void
  onCancel: () => void
}) {
  const [selected, setSelected] = useState<TemplateId>('onboarding')
  const [name, setName] = useState(TEMPLATES[0].name)

  useEffect(() => {
    const t = TEMPLATES.find((t) => t.id === selected)
    if (t) setName(t.name)
  }, [selected])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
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
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: '540px', background: '#ffffff',
          borderRadius: '18px', padding: '28px',
          boxShadow: '0 24px 80px rgba(0,0,0,0.18), 0 4px 16px rgba(0,0,0,0.08)',
          fontFamily: "'DM Sans', sans-serif",
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0f172a', margin: 0 }}>Novo Board</h2>
            <p style={{ fontSize: '13px', color: '#64748b', margin: '3px 0 0' }}>Escolha um template para começar</p>
          </div>
          <button
            onClick={onCancel}
            style={{
              width: '32px', height: '32px', border: '1px solid #e2e8f0', borderRadius: '8px',
              background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#94a3b8', transition: 'background 0.1s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#fee2e2'; e.currentTarget.style.color = '#ef4444' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#94a3b8' }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Template grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
          {TEMPLATES.map((t) => {
            const active = selected === t.id
            return (
              <button
                key={t.id}
                onClick={() => setSelected(t.id)}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
                  gap: '6px', padding: '14px 14px',
                  background: active ? `${t.color}0f` : '#f8fafc',
                  border: `1.5px solid ${active ? t.color : '#e2e8f0'}`,
                  borderRadius: '12px', cursor: 'pointer', textAlign: 'left',
                  transition: 'border-color 0.12s, background 0.12s',
                }}
                onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = '#f1f5f9' }}
                onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = '#f8fafc' }}
              >
                <span style={{ fontSize: '22px', lineHeight: 1 }}>{t.icon}</span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', lineHeight: 1.3 }}>{t.name}</span>
                <span style={{ fontSize: '11px', color: '#64748b', lineHeight: 1.4 }}>{t.description}</span>
              </button>
            )
          })}
        </div>

        {/* Board name input */}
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
          <button
            onClick={onCancel}
            style={{
              padding: '9px 18px', border: '1px solid #e2e8f0', borderRadius: '9px',
              background: 'transparent', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: '#475569',
              transition: 'background 0.12s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
          >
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
              fontSize: '13px', fontWeight: 600, transition: 'background 0.12s',
              display: 'flex', alignItems: 'center', gap: '6px',
            }}
            onMouseEnter={(e) => { if (name.trim()) e.currentTarget.style.background = '#4356E8' }}
            onMouseLeave={(e) => { if (name.trim()) e.currentTarget.style.background = '#5B6EF5' }}
          >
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
  boards,
  currentId,
  onSwitch,
  onNew,
  onDelete,
  onClose,
}: {
  boards: Board[]
  currentId: string
  onSwitch: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div
      ref={ref}
      style={{
        position: 'absolute', top: '42px', left: 0, zIndex: 1000,
        width: '240px', background: '#ffffff',
        border: '1px solid #e2e8f0', borderRadius: '12px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)',
        overflow: 'hidden', fontFamily: "'DM Sans', sans-serif",
      }}
    >
      {/* Boards list */}
      <div style={{ maxHeight: '240px', overflowY: 'auto', padding: '6px' }}>
        {boards.length === 0 && (
          <p style={{ fontSize: '12px', color: '#94a3b8', padding: '10px 10px', margin: 0 }}>Nenhum board encontrado</p>
        )}
        {boards.map((b) => {
          const isCurrent = b.id === currentId
          const isConfirm = confirmDelete === b.id
          return (
            <div
              key={b.id}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '7px 8px', borderRadius: '8px',
                background: isCurrent ? 'rgba(91,110,245,0.08)' : 'transparent',
                cursor: isCurrent ? 'default' : 'pointer',
                transition: 'background 0.1s',
              }}
              onMouseEnter={(e) => { if (!isCurrent) e.currentTarget.style.background = '#f8fafc' }}
              onMouseLeave={(e) => { if (!isCurrent) e.currentTarget.style.background = 'transparent' }}
            >
              {/* Current indicator */}
              <div style={{
                width: '16px', height: '16px', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {isCurrent && <Check size={13} color="#5B6EF5" strokeWidth={2.5} />}
              </div>

              {/* Name */}
              <span
                style={{ flex: 1, fontSize: '13px', color: isCurrent ? '#5B6EF5' : '#334155', fontWeight: isCurrent ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                onClick={() => { if (!isCurrent) { onSwitch(b.id); onClose() } }}
              >
                {b.name}
              </span>

              {/* Delete */}
              {isConfirm ? (
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDelete(b.id); setConfirmDelete(null); onClose() }}
                    title="Confirmar exclusão"
                    style={{ fontSize: '10px', fontWeight: 700, color: '#ef4444', background: '#fee2e2', border: 'none', borderRadius: '5px', padding: '2px 6px', cursor: 'pointer' }}
                  >
                    Sim
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setConfirmDelete(null) }}
                    style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', background: '#f1f5f9', border: 'none', borderRadius: '5px', padding: '2px 6px', cursor: 'pointer' }}
                  >
                    Não
                  </button>
                </div>
              ) : (
                <button
                  onClick={(e) => { e.stopPropagation(); setConfirmDelete(b.id) }}
                  title="Excluir board"
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer', padding: '2px',
                    color: 'transparent', borderRadius: '4px', display: 'flex', flexShrink: 0,
                    transition: 'color 0.1s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'transparent')}
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          )
        })}
      </div>

      {/* Footer */}
      <div style={{ borderTop: '1px solid #e2e8f0', padding: '6px' }}>
        <button
          onClick={() => { onNew(); onClose() }}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: '8px',
            padding: '8px 8px', borderRadius: '8px', background: 'transparent',
            border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: '#5B6EF5',
            transition: 'background 0.1s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(91,110,245,0.07)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          <Plus size={13} />
          Novo Board
        </button>
      </div>
    </div>
  )
}

// ─── Header ───────────────────────────────────────────────────────────────────
function Header({
  boardName, saveStatus, onRename,
  boards, currentBoardId, onSwitchBoard, onNewBoard, onDeleteBoard,
}: {
  boardName: string
  saveStatus: SaveStatus
  onRename: (name: string) => void
  boards: Board[]
  currentBoardId: string
  onSwitchBoard: (id: string) => void
  onNewBoard: () => void
  onDeleteBoard: (id: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(boardName)
  const [showDropdown, setShowDropdown] = useState(false)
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
    <header style={{
      height: '52px', background: '#ffffff', borderBottom: '1px solid #e2e8f0',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 20px', flexShrink: 0,
    }}>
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

        {/* Editable board name + switcher */}
        <div style={{ position: 'relative' }}>
          {editing ? (
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commit()
                if (e.key === 'Escape') { setDraft(boardName); setEditing(false) }
              }}
              aria-label="Nome do board"
              style={{
                fontSize: '14px', fontWeight: 600, color: '#0f172a',
                border: 'none', borderBottom: '1.5px solid #5B6EF5',
                outline: 'none', background: 'transparent',
                fontFamily: 'inherit', padding: '2px 4px', minWidth: '160px',
              }}
            />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
              <button
                onClick={() => setEditing(true)}
                title="Renomear"
                style={{
                  display: 'flex', alignItems: 'center', gap: '4px',
                  background: 'none', border: 'none', cursor: 'pointer',
                  padding: '4px 5px', borderRadius: '6px', transition: 'background 0.12s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
              >
                <span style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a' }}>{boardName}</span>
                <Pencil size={11} color="#94a3b8" />
              </button>
              <button
                onClick={() => setShowDropdown((v) => !v)}
                title="Meus boards"
                style={{
                  display: 'flex', alignItems: 'center', padding: '4px 3px',
                  background: 'none', border: 'none', cursor: 'pointer',
                  borderRadius: '5px', transition: 'background 0.12s',
                  color: '#94a3b8',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
              >
                <ChevronDown size={14} style={{ transform: showDropdown ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
              </button>
            </div>
          )}

          {showDropdown && (
            <BoardDropdown
              boards={boards}
              currentId={currentBoardId}
              onSwitch={onSwitchBoard}
              onNew={onNewBoard}
              onDelete={onDeleteBoard}
              onClose={() => setShowDropdown(false)}
            />
          )}
        </div>

        <SaveBadge status={saveStatus} />
      </div>

      {/* Avatars + share */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button
          style={{
            display: 'flex', alignItems: 'center', gap: '6px', padding: '5px 10px',
            background: 'none', border: '1px solid #e2e8f0', borderRadius: '8px',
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
                  width: '20px', height: '20px', borderRadius: '50%', background: color,
                  border: '2px solid #ffffff', marginLeft: i === 0 ? '2px' : '-6px',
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
  const [boardId, setBoardId]       = useState<string | null>(null)
  const [boardName, setBoardName]   = useState('Jornada de Onboarding')
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [seedNodes, setSeedNodes]   = useState<Node[]>(initialNodes)
  const [seedEdges, setSeedEdges]   = useState<Edge[]>(initialEdges)
  const [boards, setBoards]         = useState<Board[]>([])
  const [showTemplatePicker, setShowTemplatePicker] = useState(false)
  const [switchingBoard, setSwitchingBoard] = useState(false)

  const refreshBoards = useCallback(async () => {
    try {
      const list = await listBoards()
      setBoards(list)
    } catch {
      // Ignore — board list is non-critical
    }
  }, [])

  useEffect(() => {
    loadOrCreateBoard(initialNodes, initialEdges)
      .then((board) => {
        setBoardId(board.id)
        setBoardName(board.name)
        if (board.nodes.length > 0 || board.edges.length > 0) {
          setSeedNodes(board.nodes)
          setSeedEdges(board.edges)
        }
        refreshBoards()
      })
      .catch(() => {
        setBoardId('offline')
      })
  }, [])

  const handleRename = useCallback(async (name: string) => {
    setBoardName(name)
    setBoards((prev) => prev.map((b) => b.id === boardId ? { ...b, name } : b))
    if (boardId && boardId !== 'offline') {
      await renameBoard(boardId, name).catch(() => {})
    }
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
    } finally {
      setSwitchingBoard(false)
    }
  }, [boardId])

  const handleNewBoard = useCallback(async (templateId: TemplateId, name: string) => {
    setShowTemplatePicker(false)
    setSwitchingBoard(true)
    try {
      const { nodes, edges } = getTemplateData(templateId)
      const board = await createBoard(name, nodes, edges)
      setSeedNodes(nodes)
      setSeedEdges(edges)
      setBoardName(board.name)
      setBoardId(board.id)
      await refreshBoards()
    } finally {
      setSwitchingBoard(false)
    }
  }, [refreshBoards])

  const handleDeleteBoard = useCallback(async (id: string) => {
    await deleteBoard(id).catch(() => {})
    const newBoards = boards.filter((b) => b.id !== id)
    setBoards(newBoards)

    // If deleted the current board, switch to the next one or create blank
    if (id === boardId) {
      if (newBoards.length > 0) {
        await handleSwitchBoard(newBoards[0].id)
      } else {
        const board = await createBoard('Novo Board', [], [])
        setSeedNodes([])
        setSeedEdges([])
        setBoardName(board.name)
        setBoardId(board.id)
        await refreshBoards()
      }
    }
  }, [boardId, boards, handleSwitchBoard, refreshBoards])

  if (!boardId || switchingBoard) return <LoadingScreen />

  return (
    <div style={{ height: '100vh', overflow: 'hidden', background: '#f1f5f9', display: 'flex', flexDirection: 'column' }}>
      <Header
        boardName={boardName}
        saveStatus={saveStatus}
        onRename={handleRename}
        boards={boards}
        currentBoardId={boardId}
        onSwitchBoard={handleSwitchBoard}
        onNewBoard={() => setShowTemplatePicker(true)}
        onDeleteBoard={handleDeleteBoard}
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
