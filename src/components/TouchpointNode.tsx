import { useState, useCallback, useRef } from 'react'
import { Handle, Position, type NodeProps, useReactFlow } from '@xyflow/react'
import { ICON_MAP, TOUCHPOINT_ICONS, TOUCHPOINT_COLORS, getIcon } from '../lib/icons'

type TouchpointData = {
  iconName: string
  label: string
  color: string
}

export function TouchpointNode({ id, data, selected, isConnectable }: NodeProps) {
  const { iconName = 'MessageCircle', label = '', color = '#5B6EF5' } = data as TouchpointData
  const { setNodes } = useReactFlow()
  const [picking, setPicking] = useState(false)
  const [editingLabel, setEditingLabel] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const Icon = getIcon(iconName)

  const update = useCallback(
    (updates: Partial<TouchpointData>) =>
      setNodes((nds) =>
        nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...updates } } : n))
      ),
    [id, setNodes]
  )

  const startLabelEdit = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    setEditingLabel(true)
    setTimeout(() => inputRef.current?.focus(), 0)
  }, [])

  return (
    <div style={{ position: 'relative', display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '0' }}>

      {/* ── Icon picker popup ───────────────────────────────────── */}
      {picking && (
        <div
          className="nodrag nopan"
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            bottom: 'calc(100% + 8px)',
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: '10px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.14)',
            zIndex: 9999,
            width: '220px',
          }}
        >
          {/* Icon grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 34px)', gap: '4px', marginBottom: '8px' }}>
            {TOUCHPOINT_ICONS.map((name) => {
              const Ic = ICON_MAP[name]
              if (!Ic) return null
              const active = iconName === name
              return (
                <button
                  key={name}
                  title={name}
                  onClick={(e) => { e.stopPropagation(); update({ iconName: name }); setPicking(false) }}
                  style={{
                    width: '34px', height: '34px', borderRadius: '8px',
                    border: `1.5px solid ${active ? color : 'transparent'}`,
                    background: active ? color + '18' : 'transparent',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: active ? color : '#475569', transition: 'background 0.1s',
                  }}
                  onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = '#f1f5f9' }}
                  onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent' }}
                >
                  <Ic size={15} />
                </button>
              )
            })}
          </div>

          {/* Color swatches */}
          <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '8px', display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
            {TOUCHPOINT_COLORS.map((c) => (
              <button
                key={c}
                title={c}
                onClick={(e) => { e.stopPropagation(); update({ color: c }) }}
                style={{
                  width: '18px', height: '18px', borderRadius: '50%', border: 'none',
                  background: c, cursor: 'pointer', flexShrink: 0,
                  outline: color === c ? `2.5px solid ${c}` : 'none',
                  outlineOffset: '2px',
                  transition: 'transform 0.1s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.25)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Card ────────────────────────────────────────────────── */}
      <div
        style={{
          background: '#ffffff',
          border: `1.5px solid ${selected ? '#5B6EF5' : color + '50'}`,
          borderRadius: '10px',
          padding: '8px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          minWidth: '140px',
          boxShadow: selected
            ? '0 0 0 3px rgba(91,110,245,0.15)'
            : `0 1px 3px rgba(0,0,0,0.08), 0 0 0 3px ${color}10`,
          transition: 'border-color 0.15s, box-shadow 0.15s',
          position: 'relative',
        }}
      >
        <Handle type="source" position={Position.Top}    id="top"    isConnectable={isConnectable} style={{ top: -6 }} />
        <Handle type="source" position={Position.Right}  id="right"  isConnectable={isConnectable} style={{ right: -6 }} />
        <Handle type="source" position={Position.Bottom} id="bottom" isConnectable={isConnectable} style={{ bottom: -6 }} />
        <Handle type="source" position={Position.Left}   id="left"   isConnectable={isConnectable} style={{ left: -6 }} />

        {/* Icon button */}
        <button
          onDoubleClick={(e) => { e.stopPropagation(); setPicking((v) => !v) }}
          title="Duplo clique para trocar ícone"
          style={{
            width: '28px', height: '28px', borderRadius: '7px',
            background: color + '18',
            border: `1px solid ${color}40`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0, cursor: 'default',
            padding: 0,
          }}
        >
          <Icon size={14} color={color} />
        </button>

        {/* Editable label */}
        <div
          className="nodrag nopan"
          style={{ flex: 1, minWidth: 0 }}
          onDoubleClick={startLabelEdit}
        >
          {editingLabel ? (
            <input
              ref={inputRef}
              value={label}
              onChange={(e) => update({ label: e.target.value })}
              onBlur={() => setEditingLabel(false)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') setEditingLabel(false) }}
              style={{
                width: '100%', border: 'none',
                borderBottom: `1.5px solid ${color}`, outline: 'none',
                fontSize: '12px', fontWeight: 600, color: '#334155',
                background: 'transparent', fontFamily: 'inherit',
                padding: '0 2px',
              }}
            />
          ) : (
            <span
              style={{
                fontSize: '12px', fontWeight: 600,
                color: label ? '#334155' : '#cbd5e1',
                fontStyle: label ? 'normal' : 'italic',
                whiteSpace: 'nowrap', cursor: 'text',
                display: 'block', overflow: 'hidden', textOverflow: 'ellipsis',
              }}
              title="Duplo clique para editar"
            >
              {label || 'Canal...'}
            </span>
          )}
        </div>

        {/* Color dot */}
        <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: color, flexShrink: 0 }} />
      </div>
    </div>
  )
}
