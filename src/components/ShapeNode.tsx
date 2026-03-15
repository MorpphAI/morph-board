import { useState, useRef, useCallback } from 'react'
import { Handle, Position, NodeResizer, type NodeProps, useReactFlow } from '@xyflow/react'
import { ColorPicker } from './ColorPicker'

type ShapeVariant = 'rect' | 'circle' | 'diamond' | 'hexagon'

type ShapeData = {
  variant: ShapeVariant
  color: string
  label?: string
}

// ── Text-inside-shape editor ──────────────────────────────────────────────────
// Uses a transparent textarea overlaid on the shape, visible only in edit mode.
function ShapeLabel({
  label, color, editing,
  onDoubleClick, onChange, onBlur,
}: {
  label: string; color: string; editing: boolean
  onDoubleClick: () => void
  onChange: (v: string) => void
  onBlur: () => void
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  if (editing) {
    return (
      <textarea
        ref={ref}
        autoFocus
        value={label}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        onKeyDown={(e) => { if (e.key === 'Escape') onBlur() }}
        aria-label="Texto da forma"
        style={{
          position: 'absolute', inset: '12%',
          background: 'transparent', border: 'none', outline: 'none',
          resize: 'none', textAlign: 'center',
          fontSize: '13px', fontWeight: 500, color: '#1e293b',
          fontFamily: "'DM Sans', ui-sans-serif, sans-serif",
          lineHeight: 1.4, padding: '4px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          overflow: 'hidden',
        }}
      />
    )
  }

  return (
    <div
      onDoubleClick={onDoubleClick}
      title="Duplo clique para editar"
      style={{
        position: 'absolute', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        pointerEvents: 'auto', cursor: 'text', padding: '8px',
      }}
    >
      {label ? (
        <span style={{ fontSize: '13px', fontWeight: 500, color: '#1e293b', textAlign: 'center', lineHeight: 1.4, wordBreak: 'break-word' }}>
          {label}
        </span>
      ) : (
        <span style={{ fontSize: '11px', color: `${color}60`, fontStyle: 'italic' }}>texto...</span>
      )}
    </div>
  )
}

// ── Shape SVG renderers ───────────────────────────────────────────────────────
function RectShape({ color, fill }: { color: string; fill: string }) {
  return (
    <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <rect x="1.5" y="1.5" width="calc(100% - 3px)" height="calc(100% - 3px)"
        rx="10" ry="10"
        fill={fill} stroke={color} strokeWidth="1.5"
        style={{ width: 'calc(100% - 3px)', height: 'calc(100% - 3px)' }}
      />
    </svg>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export function ShapeNode({ id, data, selected, isConnectable }: NodeProps) {
  const { variant = 'rect', color = '#5B6EF5', label = '' } = data as ShapeData
  const { setNodes } = useReactFlow()
  const [editing, setEditing] = useState(false)

  const sync = useCallback(
    (updates: Partial<ShapeData>) =>
      setNodes((nds) => nds.map((n) => n.id === id ? { ...n, data: { ...n.data, ...updates } } : n)),
    [id, setNodes]
  )

  const fill   = `${color}18`
  const stroke = color

  const handleStyle: React.CSSProperties = {
    width: 8, height: 8,
    background: '#ffffff', border: `2px solid ${color}`, borderRadius: '2px',
  }

  // ── Diamond ────────────────────────────────────────────────────────────────
  if (variant === 'diamond') {
    return (
      <>
        <NodeResizer isVisible={selected} minWidth={80} minHeight={60}
          lineStyle={{ borderColor: color }}
          handleStyle={{ ...handleStyle, border: `2px solid ${color}` }} />
        {selected && <ColorPicker value={color} onChange={(c) => sync({ color: c })} />}

        <Handle type="source" position={Position.Top}    id="top"    isConnectable={isConnectable} style={{ top: 0 }} />
        <Handle type="source" position={Position.Right}  id="right"  isConnectable={isConnectable} style={{ right: 0 }} />
        <Handle type="source" position={Position.Bottom} id="bottom" isConnectable={isConnectable} style={{ bottom: 0 }} />
        <Handle type="source" position={Position.Left}   id="left"   isConnectable={isConnectable} style={{ left: 0 }} />

        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          {/* Diamond shape via SVG */}
          <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            <polygon
              points="50,4 96,50 50,96 4,50"
              style={{ vectorEffect: 'non-scaling-stroke' } as React.CSSProperties}
              fill={fill} stroke={stroke} strokeWidth="1.5"
            />
          </svg>
          <ShapeLabel
            label={label as string} color={color} editing={editing}
            onDoubleClick={() => setEditing(true)}
            onChange={(v) => sync({ label: v })}
            onBlur={() => setEditing(false)}
          />
        </div>
      </>
    )
  }

  // ── Hexagon ────────────────────────────────────────────────────────────────
  if (variant === 'hexagon') {
    return (
      <>
        <NodeResizer isVisible={selected} minWidth={80} minHeight={60}
          lineStyle={{ borderColor: color }} handleStyle={{ ...handleStyle, border: `2px solid ${color}` }} />
        {selected && <ColorPicker value={color} onChange={(c) => sync({ color: c })} />}

        <Handle type="source" position={Position.Top}    id="top"    isConnectable={isConnectable} style={{ top: 0 }} />
        <Handle type="source" position={Position.Right}  id="right"  isConnectable={isConnectable} style={{ right: 0 }} />
        <Handle type="source" position={Position.Bottom} id="bottom" isConnectable={isConnectable} style={{ bottom: 0 }} />
        <Handle type="source" position={Position.Left}   id="left"   isConnectable={isConnectable} style={{ left: 0 }} />

        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            <polygon
              points="25,4 75,4 96,50 75,96 25,96 4,50"
              style={{ vectorEffect: 'non-scaling-stroke' } as React.CSSProperties}
              fill={fill} stroke={stroke} strokeWidth="1.5"
            />
          </svg>
          <ShapeLabel
            label={label as string} color={color} editing={editing}
            onDoubleClick={() => setEditing(true)}
            onChange={(v) => sync({ label: v })}
            onBlur={() => setEditing(false)}
          />
        </div>
      </>
    )
  }

  // ── Circle ─────────────────────────────────────────────────────────────────
  if (variant === 'circle') {
    return (
      <>
        <NodeResizer isVisible={selected} minWidth={60} minHeight={60}
          lineStyle={{ borderColor: color }} handleStyle={{ ...handleStyle, border: `2px solid ${color}` }} />
        {selected && <ColorPicker value={color} onChange={(c) => sync({ color: c })} />}

        <Handle type="source" position={Position.Top}    id="top"    isConnectable={isConnectable} style={{ top: -5 }} />
        <Handle type="source" position={Position.Right}  id="right"  isConnectable={isConnectable} style={{ right: -5 }} />
        <Handle type="source" position={Position.Bottom} id="bottom" isConnectable={isConnectable} style={{ bottom: -5 }} />
        <Handle type="source" position={Position.Left}   id="left"   isConnectable={isConnectable} style={{ left: -5 }} />

        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: fill, border: `1.5px solid ${stroke}`, boxShadow: selected ? `0 0 0 2px ${color}30` : 'none' }} />
          <ShapeLabel
            label={label as string} color={color} editing={editing}
            onDoubleClick={() => setEditing(true)}
            onChange={(v) => sync({ label: v })}
            onBlur={() => setEditing(false)}
          />
        </div>
      </>
    )
  }

  // ── Rect (default) ─────────────────────────────────────────────────────────
  return (
    <>
      <NodeResizer isVisible={selected} minWidth={60} minHeight={40}
        lineStyle={{ borderColor: color }} handleStyle={{ ...handleStyle, border: `2px solid ${color}` }} />
      {selected && <ColorPicker value={color} onChange={(c) => sync({ color: c })} />}

      <Handle type="source" position={Position.Top}    id="top"    isConnectable={isConnectable} style={{ top: -5 }} />
      <Handle type="source" position={Position.Right}  id="right"  isConnectable={isConnectable} style={{ right: -5 }} />
      <Handle type="source" position={Position.Bottom} id="bottom" isConnectable={isConnectable} style={{ bottom: -5 }} />
      <Handle type="source" position={Position.Left}   id="left"   isConnectable={isConnectable} style={{ left: -5 }} />

      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        <div style={{
          position: 'absolute', inset: 0,
          background: fill, border: `1.5px solid ${stroke}`, borderRadius: '10px',
          boxShadow: selected ? `0 0 0 2px ${color}25, 0 2px 8px rgba(0,0,0,0.06)` : '0 1px 4px rgba(0,0,0,0.05)',
        }} />
        <ShapeLabel
          label={label as string} color={color} editing={editing}
          onDoubleClick={() => setEditing(true)}
          onChange={(v) => sync({ label: v })}
          onBlur={() => setEditing(false)}
        />
      </div>
    </>
  )
}
