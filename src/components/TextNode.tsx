import { useState, useRef, useCallback } from 'react'
import { Handle, Position, NodeResizer, type NodeProps, useReactFlow } from '@xyflow/react'

type TextData = {
  text: string
  color?: string
  fontSize?: number
  align?: 'left' | 'center' | 'right'
}

export function TextNode({ id, data, selected, isConnectable }: NodeProps) {
  const {
    text = 'Escreva aqui...',
    color = '#0f172a',
    fontSize = 14,
    align = 'left',
  } = data as TextData

  const { setNodes } = useReactFlow()
  const [editing, setEditing] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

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

  return (
    <>
      <Handle type="source" position={Position.Top}    id="top"    isConnectable={isConnectable} style={{ top: -6 }} />
      <Handle type="source" position={Position.Right}  id="right"  isConnectable={isConnectable} style={{ right: -6 }} />
      <Handle type="source" position={Position.Bottom} id="bottom" isConnectable={isConnectable} style={{ bottom: -6 }} />
      <Handle type="source" position={Position.Left}   id="left"   isConnectable={isConnectable} style={{ left: -6 }} />

      <NodeResizer
        isVisible={selected}
        minWidth={60}
        minHeight={24}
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
          padding: '4px 6px',
          border: selected || editing
            ? '1.5px dashed #5B6EF5'
            : '1.5px dashed transparent',
          borderRadius: '4px',
          cursor: editing ? 'text' : 'default',
        }}
        onDoubleClick={startEdit}
      >
        {editing ? (
          <textarea
            ref={textareaRef}
            className="nodrag"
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
              fontSize: `${fontSize}px`,
              color,
              fontFamily: 'inherit',
              lineHeight: 1.5,
              textAlign: align,
            }}
          />
        ) : (
          <p
            style={{
              fontSize: `${fontSize}px`,
              color,
              lineHeight: 1.5,
              wordBreak: 'break-word',
              whiteSpace: 'pre-wrap',
              textAlign: align,
            }}
            title="Duplo clique para editar"
          >
            {text}
          </p>
        )}
      </div>
    </>
  )
}
