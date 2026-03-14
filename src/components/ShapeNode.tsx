import { useCallback } from 'react'
import {
  Handle,
  Position,
  NodeResizer,
  type NodeProps,
  useReactFlow,
} from '@xyflow/react'
import { ColorPicker } from './ColorPicker'

type ShapeVariant = 'rect' | 'circle' | 'diamond' | 'hexagon'

type ShapeData = {
  variant: ShapeVariant
  color: string
  label?: string
}

function hexOpacity(opacity: number) {
  return Math.round(opacity * 255)
    .toString(16)
    .padStart(2, '0')
}

export function ShapeNode({ id, data, selected, isConnectable }: NodeProps) {
  const { variant = 'rect', color = '#5B6EF5', label = '' } = data as ShapeData
  const { setNodes } = useReactFlow()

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

  const borderStyle = `2px solid ${color}`
  const fillColor = `${color}${hexOpacity(0.12)}`

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={60}
        minHeight={40}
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

      <Handle type="source" position={Position.Top}    id="top"    isConnectable={isConnectable} style={{ top: -6 }} />
      <Handle type="source" position={Position.Right}  id="right"  isConnectable={isConnectable} style={{ right: -6 }} />
      <Handle type="source" position={Position.Bottom} id="bottom" isConnectable={isConnectable} style={{ bottom: -6 }} />
      <Handle type="source" position={Position.Left}   id="left"   isConnectable={isConnectable} style={{ left: -6 }} />

      {variant === 'diamond' ? (
        /* Diamond: rotated inner square + unrotated label overlay */
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          <div
            style={{
              position: 'absolute',
              inset: '10%',
              transform: 'rotate(45deg)',
              background: fillColor,
              border: borderStyle,
            }}
          />
          {label && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
              }}
            >
              <span style={{ fontSize: '12px', fontWeight: 500, color: '#1e293b', textAlign: 'center', padding: '4px' }}>
                {label}
              </span>
            </div>
          )}
        </div>
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            background: fillColor,
            border: borderStyle,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            ...(variant === 'circle' && { borderRadius: '50%' }),
            ...(variant === 'hexagon' && {
              clipPath: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
            }),
            ...(variant === 'rect' && { borderRadius: '8px' }),
          }}
        >
          {label && (
            <span
              style={{
                fontSize: '12px',
                fontWeight: 500,
                color: '#1e293b',
                textAlign: 'center',
                padding: '6px',
                lineHeight: 1.4,
              }}
            >
              {label}
            </span>
          )}
        </div>
      )}
    </>
  )
}
