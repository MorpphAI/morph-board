import { useState, useEffect, useRef } from 'react'
import {
  ChevronDown, Pencil, Settings, Share2,
  CheckCircle2, Loader2, AlertCircle,
  Check, Plus, Trash2,
} from 'lucide-react'
import { ShareDropdown } from './ShareDropdown'
import { BoardSettingsModal } from '../modals/BoardSettingsModal'
import type { SaveStatus } from '../../lib/types'
import type { Board } from '../../lib/supabase'

// ─── SaveBadge ────────────────────────────────────────────────────────────────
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

// ─── BoardDropdown ────────────────────────────────────────────────────────────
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

// ─── Header ───────────────────────────────────────────────────────────────────
export function Header({
  boardName, saveStatus, onRename,
  boards, currentBoardId, onSwitchBoard, onNewBoard, onDeleteBoard, onRenameBoard,
  onExportJson, onExportPng,
}: {
  boardName: string; saveStatus: SaveStatus; onRename: (name: string) => void
  boards: Board[]; currentBoardId: string
  onSwitchBoard: (id: string) => void
  onNewBoard: () => void
  onDeleteBoard: (id: string) => void
  onRenameBoard: (id: string, name: string) => void
  onExportJson: () => void
  onExportPng: () => void
}) {
  const [editing, setEditing]           = useState(false)
  const [draft, setDraft]               = useState(boardName)
  const [showDropdown, setShowDropdown] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showShare, setShowShare]       = useState(false)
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

      {/* Right side: settings + share */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button
          onClick={() => setShowSettings(true)}
          title="Configurações do quadro"
          style={{
            display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 10px',
            background: 'none', border: '1px solid #e2e8f0', borderRadius: '8px',
            cursor: 'pointer', fontSize: '12px', fontWeight: 500, color: '#334155',
            transition: 'background 0.12s, border-color 0.12s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#cbd5e1' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'none'; e.currentTarget.style.borderColor = '#e2e8f0' }}
        >
          <Settings size={12} color="#64748b" />
          Configurações
        </button>

        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowShare((v) => !v)}
            style={{
              display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 14px',
              background: '#5B6EF5', border: 'none', borderRadius: '8px',
              color: 'white', fontSize: '12px', fontWeight: 600, cursor: 'pointer', transition: 'background 0.12s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#4356E8')}
            onMouseLeave={(e) => (e.currentTarget.style.background = '#5B6EF5')}
          >
            <Share2 size={12} />
            Compartilhar
            <ChevronDown size={11} style={{ transform: showShare ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
          </button>

          {showShare && (
            <ShareDropdown
              onClose={() => setShowShare(false)}
              onExportJson={onExportJson}
              onExportPng={onExportPng}
            />
          )}
        </div>
      </div>

      {showSettings && (
        <BoardSettingsModal
          boardName={boardName}
          onRename={onRename}
          onClose={() => setShowSettings(false)}
        />
      )}
    </header>
  )
}
