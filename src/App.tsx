import { useCallback, useState, useEffect, useRef } from 'react'
import { ReactFlowProvider, type Edge, type Node } from '@xyflow/react'

import { initialNodes, initialEdges } from './lib/initialData'
import {
  loadOrCreateBoard, renameBoard,
  listBoards, createBoard, deleteBoard, loadBoard,
  type Board,
} from './lib/supabase'
import { TEMPLATE_BLANK, TEMPLATE_FUNIL, TEMPLATE_SUPORTE, type TemplateId } from './lib/templates'
import { TemplatePicker } from './components/modals/TemplatePicker'
import { SaveStatus } from './lib/types'
import { Header } from './components/Header/Header'
import { FlowCanvas } from './canvas/FlowCanvas'

// ─── Template data resolver ───────────────────────────────────────────────────
function getTemplateData(id: TemplateId): { nodes: Node[]; edges: Edge[] } {
  if (id === 'funil')   return TEMPLATE_FUNIL
  if (id === 'suporte') return TEMPLATE_SUPORTE
  if (id === 'blank')   return TEMPLATE_BLANK
  return { nodes: initialNodes, edges: initialEdges }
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
  const [presentationMode, setPresentationMode]     = useState(false)
  const exportJsonRef = useRef<() => void>(() => {})
  const exportPngRef  = useRef<() => void>(() => {})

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
      {!presentationMode && (
        <Header
          boardName={boardName} saveStatus={saveStatus} onRename={handleRename}
          boards={boards} currentBoardId={boardId}
          onSwitchBoard={handleSwitchBoard} onNewBoard={() => setShowTemplatePicker(true)}
          onDeleteBoard={handleDeleteBoard} onRenameBoard={handleRenameBoard}
          onExportJson={() => exportJsonRef.current()}
          onExportPng={() => exportPngRef.current()}
        />
      )}
      <ReactFlowProvider>
        <FlowCanvas
          key={boardId}
          boardId={boardId}
          initialBoardNodes={seedNodes}
          initialBoardEdges={seedEdges}
          onSaveStatus={setSaveStatus}
          onRegisterExport={(json, png) => { exportJsonRef.current = json; exportPngRef.current = png }}
          presentationMode={presentationMode}
          onTogglePresentation={() => setPresentationMode((v) => !v)}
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
