import { useCallback } from 'react'
import { Handle, Position, NodeResizer, type NodeProps, useReactFlow } from '@xyflow/react'
import { ColorPicker } from './ColorPicker'

type ArrowData = {
  color: string
  direction: 'right' | 'left' | 'up' | 'down'
  label?: string
}

const DIRECTION_ROTATION = { right: 0, down: 90, left: 180, up: 270 }

export function ArrowNode({ id, data, selected, isConnectable }: NodeProps) {
  const { color = '#5B6EF5', direction = 'right', label } = data as ArrowData
  const { setNodes } = useReactFlow()
  const rotation = DIRECTION_ROTATION[direction]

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

  const cycleDirection = useCallback(() => {
    const order: ArrowData['direction'][] = ['right', 'down', 'left', 'up']
    const next = order[(order.indexOf(direction) + 1) % 4]
    setNodes((nds) =>
      nds.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, direction: next } } : n
      )
    )
  }, [id, direction, setNodes])

  return (
    <>
      <Handle type="source" position={Position.Top}    id="top"    isConnectable={isConnectable} style={{ top: -6 }} />
      <Handle type="source" position={Position.Right}  id="right"  isConnectable={isConnectable} style={{ right: -6 }} />
      <Handle type="source" position={Position.Bottom} id="bottom" isConnectable={isConnectable} style={{ bottom: -6 }} />
      <Handle type="source" position={Position.Left}   id="left"   isConnectable={isConnectable} style={{ left: -6 }} />

      <NodeResizer
        isVisible={selected}
        minWidth={60}
        minHeight={20}
        lineStyle={{ borderColor: '#5B6EF5' }}
        handleStyle={{
          width: '8px',
          height: '8px',
          background: '#ffffff',
          border: '2px solid #5B6EF5',
          borderRadius: '2px',
        }}
      />

      {selected && <ColorPicker value={color} onChange={updateColor} />}

      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          cursor: 'default',
        }}
        onDoubleClick={cycleDirection}
        title="Duplo clique para girar"
      >
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 200 40"
          preserveAspectRatio="none"
          style={{ transform: `rotate(${rotation}deg)`, overflow: 'visible' }}
        >
          <defs>
            <marker
              id={`arrowhead-${id}`}
              markerWidth="10"
              markerHeight="8"
              refX="9"
              refY="4"
              orient="auto"
            >
              <path d="M 0 0 L 10 4 L 0 8 z" fill={color} />
            </marker>
          </defs>
          <line
            x1="8"
            y1="20"
            x2="188"
            y2="20"
            stroke={color}
            strokeWidth="2.5"
            markerEnd={`url(#arrowhead-${id})`}
            strokeLinecap="round"
          />
        </svg>

        {label && (
          <span
            style={{
              position: 'absolute',
              fontSize: '11px',
              fontWeight: 500,
              color,
              background: '#ffffff',
              padding: '0 4px',
              borderRadius: '3px',
              pointerEvents: 'none',
            }}
          >
            {label}
          </span>
        )}
      </div>
    </>
  )
}
