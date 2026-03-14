import { useState, useRef, useCallback } from 'react'
import { Handle, Position, NodeResizer, type NodeProps, useReactFlow } from '@xyflow/react'
import { ColorPicker } from './ColorPicker'

type StickyData = {
  text: string
  color: string
}

// Text color for each post-it background
const TEXT_COLOR: Record<string, string> = {
  '#fef08a': '#713f12',
  '#fda4af': '#7f1d1d',
  '#bfdbfe': '#1e3a8a',
  '#bbf7d0': '#064e3b',
  '#fed7aa': '#7c2d12',
  '#ddd6fe': '#3b0764',
}

function getTextColor(bg: string): string {
  return TEXT_COLOR[bg] ?? '#1e293b'
}

export function StickyNode({ id, data, selected, isConnectable }: NodeProps) {
  const { text = 'Clique duplo para editar...', color = '#fef08a' } = data as StickyData
  const { setNodes } = useReactFlow()
  const [editing, setEditing] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const textColor = getTextColor(color)

  const startEdit = useCallback(() => {
    setEditing(true)
    setTimeout(() => {
      textareaRef.current?.focus()
      textareaRef.current?.select()
    }, 0)
  }, [])

  const handleChange = useCallback(
    (value: string) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === id ? { ...n, data: { ...n.data, text: value } } : n
        )
      )
    },
    [id, setNodes]
  )

  const updateColor = useCallback(
    (newColor: string) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === id ? { ...n, data: { ...n.data, color: newColor } } : n
        )
      )
    },
    [id, setNodes]
  )

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={120}
        minHeight={110}
        lineStyle={{ borderColor: '#5B6EF5' }}
        handleStyle={{
          width: '8px',
          height: '8px',
          background: '#ffffff',
          border: '2px solid #5B6EF5',
          borderRadius: '2px',
        }}
      />

      <div
        style={{
          width: '100%',
          height: '100%',
          background: color,
          position: 'relative',
          boxShadow: selected
            ? `0 0 0 2px #5B6EF5, 3px 6px 16px rgba(0,0,0,0.18)`
            : '3px 6px 12px rgba(0,0,0,0.12), 1px 2px 4px rgba(0,0,0,0.06)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Color picker */}
        {selected && <ColorPicker value={color} onChange={updateColor} />}

        {/* Tape strip */}
        <div
          style={{
            position: 'absolute',
            top: '-9px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '42px',
            height: '18px',
            background: 'rgba(255,255,255,0.55)',
            borderRadius: '2px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            zIndex: 1,
          }}
        />

        {/* Header strip (same hue, slightly darker) */}
        <div
          style={{
            height: '6px',
            background: 'rgba(0,0,0,0.06)',
            flexShrink: 0,
          }}
        />

        {/* Text area */}
        <div
          style={{ flex: 1, padding: '10px 12px 16px', overflow: 'hidden' }}
          onDoubleClick={startEdit}
        >
          {editing ? (
            <textarea
              ref={textareaRef}
              className="nodrag nopan"
              value={text}
              onChange={(e) => handleChange(e.target.value)}
              onBlur={() => setEditing(false)}
              style={{
                width: '100%',
                height: '100%',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                resize: 'none',
                fontSize: '12px',
                color: textColor,
                fontFamily: 'inherit',
                lineHeight: 1.55,
                padding: 0,
              }}
            />
          ) : (
            <p
              style={{
                fontSize: '12px',
                color: textColor,
                lineHeight: 1.55,
                wordBreak: 'break-word',
                whiteSpace: 'pre-wrap',
                cursor: 'default',
                margin: 0,
              }}
              title="Duplo clique para editar"
            >
              {text}
            </p>
          )}
        </div>

        {/* Fold corner (bottom-right triangle) */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: 0,
            height: 0,
            borderLeft: '18px solid transparent',
            borderBottom: `18px solid rgba(0,0,0,0.1)`,
          }}
        />
      </div>

      {/* Handles */}
      <Handle type="target" position={Position.Top}    isConnectable={isConnectable} style={{ top: -6 }} />
      <Handle type="source" position={Position.Bottom} isConnectable={isConnectable} style={{ bottom: -6 }} />
      <Handle type="target" position={Position.Left}   isConnectable={isConnectable} style={{ left: -6 }} />
      <Handle type="source" position={Position.Right}  isConnectable={isConnectable} style={{ right: -6 }} />
    </>
  )
}
