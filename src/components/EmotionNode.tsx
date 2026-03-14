import { useState, useCallback, useRef } from 'react'
import { Handle, Position, type NodeProps, useReactFlow } from '@xyflow/react'
import { ICON_MAP, EMOTION_ICONS, getIcon } from '../lib/icons'

type EmotionData = {
  iconName: string
  label: string
  value: number
}

function valueToColor(v: number) {
  if (v >= 4) return '#10b981'
  if (v === 3) return '#f59e0b'
  return '#ef4444'
}

export function EmotionNode({ id, data, selected, isConnectable }: NodeProps) {
  const { iconName = 'Meh', label = '', value = 3 } = data as EmotionData
  const { setNodes } = useReactFlow()
  const [picking, setPicking] = useState(false)
  const [editingLabel, setEditingLabel] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const color = valueToColor(value)
  const Icon = getIcon(iconName)

  const update = useCallback(
    (updates: Partial<EmotionData>) =>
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
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0' }}>
      {/* Icon picker popup */}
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
            borderRadius: '12px',
            padding: '8px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
            zIndex: 9999,
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 30px)',
            gap: '4px',
          }}
        >
          {EMOTION_ICONS.map((name) => {
            const Ic = ICON_MAP[name]
            if (!Ic) return null
            const active = iconName === name
            return (
              <button
                key={name}
                title={name}
                onClick={(e) => { e.stopPropagation(); update({ iconName: name }); setPicking(false) }}
                style={{
                  width: '30px', height: '30px', borderRadius: '7px',
                  border: `1.5px solid ${active ? '#5B6EF5' : 'transparent'}`,
                  background: active ? 'rgba(91,110,245,0.1)' : 'transparent',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: active ? '#5B6EF5' : '#475569', transition: 'background 0.1s',
                }}
                onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = '#f1f5f9' }}
                onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent' }}
              >
                <Ic size={15} />
              </button>
            )
          })}
        </div>
      )}

      {/* Circle node */}
      <div
        onDoubleClick={() => setPicking((v) => !v)}
        style={{
          background: '#ffffff',
          border: `1.5px solid ${selected ? '#5B6EF5' : color + '55'}`,
          borderRadius: '50%',
          width: '72px', height: '72px',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: '3px',
          boxShadow: selected
            ? '0 0 0 3px rgba(91,110,245,0.15)'
            : `0 1px 4px rgba(0,0,0,0.1), 0 0 0 3px ${color}15`,
          transition: 'border-color 0.15s, box-shadow 0.15s',
          cursor: 'default', position: 'relative',
        }}
        title="Duplo clique para trocar ícone"
      >
        <Handle type="source" position={Position.Top}    id="top"    isConnectable={isConnectable} style={{ top: -6 }} />
        <Handle type="source" position={Position.Right}  id="right"  isConnectable={isConnectable} style={{ right: -6 }} />
        <Handle type="source" position={Position.Bottom} id="bottom" isConnectable={isConnectable} style={{ bottom: -6 }} />
        <Handle type="source" position={Position.Left}   id="left"   isConnectable={isConnectable} style={{ left: -6 }} />

        <Icon size={20} color={color} strokeWidth={2} />
      </div>

      {/* Editable label below the circle */}
      <div
        className="nodrag nopan"
        style={{ marginTop: '4px', minWidth: '80px', textAlign: 'center' }}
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
              width: '80px', textAlign: 'center', border: 'none',
              borderBottom: `1.5px solid ${color}`, outline: 'none',
              fontSize: '10px', fontWeight: 700, color,
              background: 'transparent', fontFamily: 'inherit',
              padding: '0 2px',
            }}
          />
        ) : (
          <span
            style={{
              fontSize: '10px', fontWeight: 600, color: label ? color : '#cbd5e1',
              letterSpacing: '0.02em', cursor: 'text',
              fontStyle: label ? 'normal' : 'italic',
            }}
            title="Duplo clique para editar rótulo"
          >
            {label || 'rótulo...'}
          </span>
        )}
      </div>

      {/* Value dots */}
      <div
        className="nodrag nopan"
        style={{
          display: 'flex', gap: '3px', alignItems: 'center',
          marginTop: '3px',
          background: '#ffffff', borderRadius: '20px',
          padding: '2px 5px', border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        }}
      >
        {[1, 2, 3, 4, 5].map((v) => (
          <button
            key={v}
            onClick={(e) => { e.stopPropagation(); update({ value: v }) }}
            title={`Intensidade ${v}`}
            style={{
              width: '7px', height: '7px', borderRadius: '50%', border: 'none',
              cursor: 'pointer', padding: 0,
              background: v <= value ? valueToColor(value) : '#e2e8f0',
              transition: 'background 0.1s, transform 0.1s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.35)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          />
        ))}
      </div>
    </div>
  )
}
