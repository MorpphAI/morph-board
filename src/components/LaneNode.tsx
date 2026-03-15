import { useState, useRef, useCallback } from 'react'
import { NodeResizer, useReactFlow, type NodeProps } from '@xyflow/react'

type LaneData = {
  label: string
  color: string
  interactive?: boolean
}

const LANE_COLORS = [
  '#5B6EF5', '#0ea5e9', '#10b981', '#f59e0b',
  '#ef4444', '#8b5cf6', '#64748b', '#0f172a',
]

export function LaneNode({ id, data, selected }: NodeProps) {
  const { label, color, interactive } = data as LaneData
  const { setNodes } = useReactFlow()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(label)

  const sync = useCallback(
    (updates: Partial<LaneData>) =>
      setNodes((nds) => nds.map((n) => n.id === id ? { ...n, data: { ...n.data, ...updates } } : n)),
    [id, setNodes]
  )

  const commitLabel = useCallback(() => {
    const val = draft.trim() || label
    setDraft(val)
    sync({ label: val })
    setEditing(false)
  }, [draft, label, sync])

  // ── Static (demo / template) lane ─────────────────────────────────────────
  if (!interactive) {
    return (
      <div style={{
        width: '100%', height: '100%', position: 'relative',
        pointerEvents: 'none',
        background: `${color}0d`,
        borderTop: `1px solid ${color}30`,
        borderBottom: `1px solid ${color}30`,
      }}>
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '3px', background: color, opacity: 0.5 }} />
        <div style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }}>
          <span style={{ color, fontSize: '10px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.8 }}>
            {label}
          </span>
        </div>
      </div>
    )
  }

  // ── Interactive (user-created) lane ────────────────────────────────────────
  return (
    <>
      <NodeResizer
        minWidth={200} minHeight={60}
        isVisible={!!selected}
        lineStyle={{ borderColor: color, borderWidth: 1.5 }}
        handleStyle={{ background: '#fff', border: `2px solid ${color}`, borderRadius: '3px', width: 8, height: 8 }}
      />
      <div style={{
        width: '100%', height: '100%', position: 'relative',
        background: `${color}0d`,
        border: selected ? `1.5px dashed ${color}50` : `1px solid ${color}25`,
        borderRadius: '10px',
        cursor: 'default',
      }}>
        {/* Left stripe */}
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '4px', background: color, opacity: 0.55, borderRadius: '10px 0 0 10px' }} />

        {/* Label */}
        <div style={{ position: 'absolute', left: '16px', top: '14px' }}>
          {editing ? (
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitLabel}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitLabel()
                if (e.key === 'Escape') { setDraft(label); setEditing(false) }
              }}
              aria-label="Nome da faixa"
              style={{
                fontSize: '11px', fontWeight: 700, color,
                background: 'transparent', border: 'none',
                borderBottom: `1.5px solid ${color}`,
                outline: 'none', fontFamily: 'inherit',
                letterSpacing: '0.08em', textTransform: 'uppercase',
                minWidth: '80px', padding: '1px 2px',
              }}
            />
          ) : (
            <span
              onDoubleClick={() => { setDraft(label); setEditing(true) }}
              title="Duplo clique para renomear"
              style={{
                color, fontSize: '10px', fontWeight: 700,
                letterSpacing: '0.1em', textTransform: 'uppercase',
                opacity: 0.85, cursor: 'text', userSelect: 'none',
              }}
            >
              {label}
            </span>
          )}
        </div>

        {/* Color swatches (visible when selected) */}
        {selected && (
          <div style={{ position: 'absolute', right: '12px', top: '10px', display: 'flex', gap: '4px' }}>
            {LANE_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => sync({ color: c })}
                title={c}
                style={{
                  width: '14px', height: '14px', borderRadius: '50%',
                  background: c, cursor: 'pointer',
                  border: color === c ? '2.5px solid #0f172a' : '1.5px solid rgba(0,0,0,0.1)',
                  transition: 'transform 0.1s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.35)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              />
            ))}
          </div>
        )}
      </div>
    </>
  )
}
