import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useReactFlow } from '@xyflow/react'
import { marked } from 'marked'
import { _pushSnapshotRef } from '../lib/globalRefs'
import {
  X, Paperclip, Plus, Trash2, Eye, Pen,
  CheckSquare, Square, MessageSquare, Send,
  ChevronDown, ChevronUp,
} from 'lucide-react'
import { ICON_MAP, ICON_GROUPS, getIcon } from '../lib/icons'

marked.setOptions({ breaks: true, gfm: true })

type ChecklistItem = { id: string; text: string; done: boolean }
type Comment = { id: string; author: string; initials: string; color: string; text: string; time: string }

type StepData = {
  title: string
  description: string
  icon: string
  attachments?: string[]
  checklist?: ChecklistItem[]
  comments?: Comment[]
  status?: 'doing' | 'done' | 'blocked'
}

type StepModalProps = {
  nodeId: string
  data: StepData
  onClose: () => void
}

const AVATAR_COLORS = ['#5B6EF5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']
function randomAvatarColor() { return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)] }
function initials(name: string) { return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) }

export function StepModal({ nodeId, data, onClose }: StepModalProps) {
  const { setNodes } = useReactFlow()

  const [title, setTitle]           = useState(data.title)
  const [description, setDescription] = useState(data.description ?? '')
  const [icon, setIcon]             = useState(data.icon ?? 'Flag')
  const [attachments, setAttachments] = useState<string[]>(data.attachments ?? [])
  const [checklist, setChecklist]   = useState<ChecklistItem[]>(data.checklist ?? [])
  const [comments, setComments]     = useState<Comment[]>(data.comments ?? [])
  const [status, setStatus]         = useState<'doing' | 'done' | 'blocked' | undefined>(data.status)

  const [descMode, setDescMode]     = useState<'preview' | 'edit'>('preview')
  const [showIconPicker, setShowIconPicker] = useState(false)
  const [newAttachment, setNewAttachment] = useState('')
  const [addingAttachment, setAddingAttachment] = useState(false)
  const [newCheckItem, setNewCheckItem] = useState('')
  const [addingCheck, setAddingCheck] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [commentAuthor] = useState('Você')
  const [commentColor]  = useState(randomAvatarColor)

  const textareaRef    = useRef<HTMLTextAreaElement>(null)
  const checkInputRef  = useRef<HTMLInputElement>(null)

  const sync = useCallback(
    (updates: Partial<StepData>) =>
      setNodes((nds) =>
        nds.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...updates } } : n))
      ),
    [nodeId, setNodes]
  )

  useEffect(() => { sync({ title }) },        [title])
  useEffect(() => { sync({ description }) },  [description])
  useEffect(() => { sync({ icon }) },         [icon])
  useEffect(() => { sync({ attachments }) },  [attachments])
  useEffect(() => { sync({ checklist }) },    [checklist])
  useEffect(() => { sync({ comments }) },     [comments])
  useEffect(() => { sync({ status }) },       [status])

  const handleClose = useCallback(() => {
    _pushSnapshotRef.current()
    onClose()
  }, [onClose])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') handleClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handleClose])

  useEffect(() => {
    if (descMode === 'edit') setTimeout(() => textareaRef.current?.focus(), 50)
  }, [descMode])

  useEffect(() => {
    if (addingCheck) setTimeout(() => checkInputRef.current?.focus(), 50)
  }, [addingCheck])

  const Icon = getIcon(icon)

  const mdHtml = description.trim()
    ? (marked(description) as string)
    : '<p style="color:#94a3b8;font-style:italic">Nenhuma descrição. Clique para começar.</p>'

  // ── Attachments
  const addAttachment = () => {
    const val = newAttachment.trim()
    if (!val) return
    setAttachments((a) => [...a, val])
    setNewAttachment('')
    setAddingAttachment(false)
  }

  // ── Checklist
  const doneCount = checklist.filter((c) => c.done).length
  const progress  = checklist.length ? Math.round((doneCount / checklist.length) * 100) : 0

  const addCheckItem = () => {
    const val = newCheckItem.trim()
    if (!val) return
    setChecklist((c) => [...c, { id: `ck-${Date.now()}`, text: val, done: false }])
    setNewCheckItem('')
  }

  const toggleCheck = (id: string) =>
    setChecklist((c) => c.map((item) => item.id === id ? { ...item, done: !item.done } : item))

  const removeCheck = (id: string) =>
    setChecklist((c) => c.filter((item) => item.id !== id))

  // ── Comments
  const addComment = () => {
    const val = commentText.trim()
    if (!val) return
    const now = new Date()
    setComments((c) => [
      ...c,
      {
        id: `cm-${Date.now()}`,
        author: commentAuthor,
        initials: initials(commentAuthor),
        color: commentColor,
        text: val,
        time: now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      },
    ])
    setCommentText('')
  }

  return createPortal(
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(15,23,42,0.45)',
        backdropFilter: 'blur(3px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '24px',
      }}
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: '680px', maxHeight: '90vh',
          background: '#ffffff', borderRadius: '16px',
          boxShadow: '0 24px 80px rgba(0,0,0,0.18), 0 4px 16px rgba(0,0,0,0.08)',
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
          fontFamily: "'DM Sans', sans-serif",
        }}
      >
        {/* ── Header ─────────────────────────────────────────── */}
        <div style={{ padding: '20px 24px 0', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <button
              onClick={() => setShowIconPicker((v) => !v)}
              title="Trocar ícone"
              style={{
                width: '44px', height: '44px', flexShrink: 0, marginTop: '2px',
                borderRadius: '10px',
                border: `1.5px solid ${showIconPicker ? '#5B6EF5' : '#e2e8f0'}`,
                background: showIconPicker ? 'rgba(91,110,245,0.1)' : 'rgba(91,110,245,0.06)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', transition: 'background 0.12s, border-color 0.12s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(91,110,245,0.12)'; e.currentTarget.style.borderColor = '#5B6EF5' }}
              onMouseLeave={(e) => {
                if (!showIconPicker) {
                  e.currentTarget.style.background = 'rgba(91,110,245,0.06)'
                  e.currentTarget.style.borderColor = '#e2e8f0'
                }
              }}
            >
              <Icon size={20} color="#5B6EF5" />
            </button>

            <div style={{ flex: 1 }}>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{
                  width: '100%', border: 'none', outline: 'none',
                  fontSize: '20px', fontWeight: 700, color: '#0f172a',
                  background: 'transparent', lineHeight: '1.3',
                  fontFamily: 'inherit',
                }}
                placeholder="Título da etapa"
                aria-label="Título da etapa"
              />
              <div style={{ height: '1px', background: '#e2e8f0', marginTop: '6px' }} />
            </div>

            <button
              onClick={handleClose}
              aria-label="Fechar"
              style={{
                width: '32px', height: '32px', flexShrink: 0,
                border: '1px solid #e2e8f0', borderRadius: '8px',
                background: 'transparent', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#94a3b8', transition: 'background 0.1s, color 0.1s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#fee2e2'; e.currentTarget.style.color = '#ef4444' }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#94a3b8' }}
            >
              <X size={15} />
            </button>
          </div>

          {/* ── Icon picker ─────────────────────────────────── */}
          {showIconPicker && (
            <div style={{ marginTop: '12px', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px', background: '#f8fafc', maxHeight: '220px', overflowY: 'auto' }}>
              {ICON_GROUPS.map((group) => (
                <div key={group.label} style={{ marginBottom: '10px' }}>
                  <p style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>
                    {group.label}
                  </p>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    {group.names.map((name) => {
                      const Ic = ICON_MAP[name]
                      if (!Ic) return null
                      const active = icon === name
                      return (
                        <button
                          key={name}
                          onClick={() => { setIcon(name); setShowIconPicker(false) }}
                          title={name}
                          style={{
                            width: '34px', height: '34px', borderRadius: '8px',
                            border: `1.5px solid ${active ? '#5B6EF5' : 'transparent'}`,
                            background: active ? 'rgba(91,110,245,0.1)' : 'transparent',
                            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            transition: 'background 0.1s',
                            color: active ? '#5B6EF5' : '#475569',
                          }}
                          onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = '#e9edf3' }}
                          onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent' }}
                        >
                          <Ic size={16} />
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Scrollable body ─────────────────────────────────── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 24px 28px' }}>

          {/* ── Status ──────────────────────────────────────── */}
          <SectionHeader label="Status" />
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '4px' }}>
            {(
              [
                { value: 'doing',   label: 'Em andamento', color: '#5B6EF5', activeBg: 'rgba(91,110,245,0.1)'  },
                { value: 'done',    label: 'Concluído',    color: '#10b981', activeBg: 'rgba(16,185,129,0.1)'  },
                { value: 'blocked', label: 'Bloqueado',    color: '#ef4444', activeBg: 'rgba(239,68,68,0.08)'  },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                onClick={() => setStatus(opt.value)}
                style={{
                  fontSize: '10px', fontWeight: 600,
                  borderRadius: '20px', padding: '3px 10px',
                  cursor: 'pointer',
                  border: `1.5px solid ${opt.color}`,
                  color: opt.color,
                  background: status === opt.value ? opt.activeBg : 'transparent',
                  transition: 'background 0.12s',
                  fontFamily: 'inherit',
                }}
              >
                {opt.label}
              </button>
            ))}
            {status && (
              <button
                onClick={() => setStatus(undefined)}
                style={{
                  fontSize: '10px', fontWeight: 600,
                  borderRadius: '20px', padding: '3px 10px',
                  cursor: 'pointer',
                  border: '1.5px solid #cbd5e1',
                  color: '#64748b',
                  background: 'transparent',
                  transition: 'background 0.12s',
                  fontFamily: 'inherit',
                }}
              >
                Limpar
              </button>
            )}
          </div>

          {/* ── Description ─────────────────────────────────── */}
          <SectionHeader
            label="Descrição"
            action={
              <button
                onClick={() => setDescMode(descMode === 'edit' ? 'preview' : 'edit')}
                style={actionBtnStyle}
              >
                {descMode === 'edit' ? <Eye size={11} /> : <Pen size={11} />}
                {descMode === 'edit' ? 'Visualizar' : 'Editar'}
              </button>
            }
          />

          {descMode === 'edit' ? (
            <textarea
              ref={textareaRef}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={'Escreva em Markdown...\n\n# Título\n**negrito**, *itálico*, `código`\n- item de lista'}
              aria-label="Descrição"
              style={{
                width: '100%', minHeight: '160px', resize: 'vertical',
                border: '1.5px solid #e2e8f0', borderRadius: '10px',
                padding: '12px 14px', outline: 'none',
                fontFamily: "'SF Mono', 'Fira Code', Consolas, monospace",
                fontSize: '13px', color: '#334155', lineHeight: 1.7,
                background: '#fafafa', transition: 'border-color 0.15s',
                boxSizing: 'border-box',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#5B6EF5')}
              onBlur={(e) => (e.target.style.borderColor = '#e2e8f0')}
            />
          ) : (
            <div
              className="md-preview"
              style={{ minHeight: '60px', cursor: 'text' }}
              onClick={() => setDescMode('edit')}
              dangerouslySetInnerHTML={{ __html: mdHtml }}
            />
          )}

          {/* ── Checklist ───────────────────────────────────── */}
          <SectionHeader
            label={`Checklist${checklist.length ? ` (${doneCount}/${checklist.length})` : ''}`}
            action={
              <button onClick={() => setAddingCheck(true)} style={actionBtnStyle}>
                <Plus size={11} /> Adicionar
              </button>
            }
          />

          {checklist.length > 0 && (
            <div style={{ marginBottom: '8px' }}>
              {/* Progress bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <div style={{ flex: 1, height: '4px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${progress}%`, height: '100%',
                      background: progress === 100 ? '#10b981' : '#5B6EF5',
                      borderRadius: '4px',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
                <span style={{ fontSize: '11px', fontWeight: 600, color: progress === 100 ? '#10b981' : '#64748b', minWidth: '30px', textAlign: 'right' }}>
                  {progress}%
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '8px',
                      padding: '6px 8px', borderRadius: '8px',
                      background: item.done ? '#f0fdf4' : 'transparent',
                      transition: 'background 0.15s',
                    }}
                  >
                    <button
                      onClick={() => toggleCheck(item.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, flexShrink: 0, color: item.done ? '#10b981' : '#94a3b8', display: 'flex' }}
                      aria-label={item.done ? 'Desmarcar' : 'Marcar como concluído'}
                    >
                      {item.done ? <CheckSquare size={16} /> : <Square size={16} />}
                    </button>
                    <span style={{
                      flex: 1, fontSize: '13px',
                      color: item.done ? '#94a3b8' : '#334155',
                      textDecoration: item.done ? 'line-through' : 'none',
                      lineHeight: 1.4,
                    }}>
                      {item.text}
                    </span>
                    <button
                      onClick={() => removeCheck(item.id)}
                      aria-label="Remover item"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', borderRadius: '4px', color: 'transparent', transition: 'color 0.1s', display: 'flex' }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = '#ef4444' }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = 'transparent' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {addingCheck ? (
            <div style={{ display: 'flex', gap: '6px', marginBottom: '4px' }}>
              <input
                ref={checkInputRef}
                value={newCheckItem}
                onChange={(e) => setNewCheckItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addCheckItem()
                  if (e.key === 'Escape') { setAddingCheck(false); setNewCheckItem('') }
                }}
                placeholder="Novo item de checklist..."
                aria-label="Novo item de checklist"
                style={{
                  flex: 1, padding: '8px 10px', border: '1.5px solid #5B6EF5',
                  borderRadius: '8px', outline: 'none', fontSize: '13px',
                  color: '#334155', fontFamily: 'inherit', background: '#fff',
                }}
              />
              <button
                onClick={addCheckItem}
                style={{ padding: '8px 14px', background: '#5B6EF5', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}
              >
                OK
              </button>
              <button
                onClick={() => { setAddingCheck(false); setNewCheckItem('') }}
                style={{ padding: '8px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer', color: '#64748b', display: 'flex', alignItems: 'center' }}
              >
                <X size={14} />
              </button>
            </div>
          ) : checklist.length === 0 && (
            <p style={{ fontSize: '13px', color: '#94a3b8', fontStyle: 'italic', marginBottom: '4px' }}>Nenhum item. Clique em Adicionar para começar.</p>
          )}

          {/* ── Attachments ─────────────────────────────────── */}
          <SectionHeader
            label="Anexos"
            action={
              <button onClick={() => setAddingAttachment(true)} style={actionBtnStyle}>
                <Plus size={11} /> Adicionar
              </button>
            }
          />

          {attachments.length === 0 && !addingAttachment && (
            <p style={{ fontSize: '13px', color: '#94a3b8', fontStyle: 'italic' }}>Nenhum anexo.</p>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {attachments.map((att, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '8px 10px', background: '#f8fafc', borderRadius: '8px',
                border: '1px solid #e2e8f0',
              }}>
                <Paperclip size={13} color="#94a3b8" style={{ flexShrink: 0 }} />
                <span style={{ flex: 1, fontSize: '13px', color: '#334155', wordBreak: 'break-all' }}>{att}</span>
                <button
                  onClick={() => setAttachments((a) => a.filter((_, j) => j !== i))}
                  aria-label="Remover anexo"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '2px', borderRadius: '4px', display: 'flex' }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = '#ef4444' }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = '#94a3b8' }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}

            {addingAttachment && (
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  autoFocus
                  value={newAttachment}
                  onChange={(e) => setNewAttachment(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') addAttachment()
                    if (e.key === 'Escape') setAddingAttachment(false)
                  }}
                  placeholder="Nome do arquivo ou URL..."
                  aria-label="Nome do anexo"
                  style={{
                    flex: 1, padding: '8px 10px', border: '1.5px solid #5B6EF5',
                    borderRadius: '8px', outline: 'none', fontSize: '13px',
                    color: '#334155', fontFamily: 'inherit',
                  }}
                />
                <button onClick={addAttachment} style={{ padding: '8px 14px', background: '#5B6EF5', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
                  OK
                </button>
                <button onClick={() => setAddingAttachment(false)} style={{ padding: '8px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer', color: '#64748b', display: 'flex', alignItems: 'center' }}>
                  <X size={14} />
                </button>
              </div>
            )}
          </div>

          {/* ── Comments ────────────────────────────────────── */}
          <SectionHeader
            label={`Comentários da equipe${comments.length ? ` (${comments.length})` : ''}`}
            icon={<MessageSquare size={12} color="#64748b" />}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '12px' }}>
            {comments.length === 0 && (
              <p style={{ fontSize: '13px', color: '#94a3b8', fontStyle: 'italic' }}>Nenhum comentário ainda.</p>
            )}
            {comments.map((cm) => (
              <div key={cm.id} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <div style={{
                  width: '30px', height: '30px', borderRadius: '50%', flexShrink: 0,
                  background: cm.color, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '11px', fontWeight: 700, color: 'white',
                }}>
                  {cm.initials}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '3px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#0f172a' }}>{cm.author}</span>
                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>{cm.time}</span>
                  </div>
                  <p style={{
                    fontSize: '13px', color: '#334155', lineHeight: 1.5,
                    background: '#f8fafc', border: '1px solid #e2e8f0',
                    borderRadius: '8px', padding: '8px 10px', margin: 0,
                  }}>
                    {cm.text}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Comment input */}
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
            <div style={{
              width: '30px', height: '30px', borderRadius: '50%', flexShrink: 0,
              background: commentColor, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '11px', fontWeight: 700, color: 'white',
            }}>
              {initials(commentAuthor)}
            </div>
            <div style={{ flex: 1, position: 'relative' }}>
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addComment() }
                }}
                placeholder="Adicionar comentário... (Enter para enviar)"
                aria-label="Novo comentário"
                rows={2}
                style={{
                  width: '100%', padding: '8px 40px 8px 12px', resize: 'none',
                  border: '1.5px solid #e2e8f0', borderRadius: '10px',
                  outline: 'none', fontSize: '13px', color: '#334155',
                  lineHeight: 1.5, fontFamily: 'inherit', background: '#fafafa',
                  transition: 'border-color 0.15s', boxSizing: 'border-box',
                }}
                onFocus={(e) => (e.target.style.borderColor = '#5B6EF5')}
                onBlur={(e) => (e.target.style.borderColor = '#e2e8f0')}
              />
              <button
                onClick={addComment}
                disabled={!commentText.trim()}
                aria-label="Enviar comentário"
                style={{
                  position: 'absolute', right: '8px', bottom: '8px',
                  width: '26px', height: '26px', borderRadius: '7px',
                  background: commentText.trim() ? '#5B6EF5' : '#e2e8f0',
                  border: 'none', cursor: commentText.trim() ? 'pointer' : 'default',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'background 0.15s',
                }}
              >
                <Send size={12} color={commentText.trim() ? 'white' : '#94a3b8'} />
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>,
    document.body
  )
}

const actionBtnStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: '4px',
  fontSize: '11px', fontWeight: 600, color: '#475569',
  background: '#f1f5f9', border: '1px solid #e2e8f0',
  borderRadius: '6px', padding: '3px 8px', cursor: 'pointer',
}

function SectionHeader({ label, action, icon }: { label: string; action?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '18px 0 8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
        {icon}
        <p style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>
          {label}
        </p>
      </div>
      {action}
    </div>
  )
}
