import { Handle, Position, type NodeProps } from '@xyflow/react'

type TouchpointData = {
  label: string
  icon: string
  color: string
}

export function TouchpointNode({ data, selected, isConnectable }: NodeProps) {
  const { label, icon, color } = data as TouchpointData

  return (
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
          : '0 1px 3px rgba(0,0,0,0.08)',
        transition: 'border-color 0.15s, box-shadow 0.15s',
      }}
    >
      <Handle type="source" position={Position.Top}    id="top"    isConnectable={isConnectable} style={{ top: -6 }} />
      <Handle type="source" position={Position.Right}  id="right"  isConnectable={isConnectable} style={{ right: -6 }} />
      <Handle type="source" position={Position.Bottom} id="bottom" isConnectable={isConnectable} style={{ bottom: -6 }} />
      <Handle type="source" position={Position.Left}   id="left"   isConnectable={isConnectable} style={{ left: -6 }} />

      <div
        style={{
          width: '26px',
          height: '26px',
          borderRadius: '7px',
          background: color + '18',
          border: `1px solid ${color}40`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '13px',
          flexShrink: 0,
        }}
      >
        {icon}
      </div>

      <span
        style={{
          fontSize: '12px',
          fontWeight: 600,
          color: '#334155',
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </span>

      <div
        style={{
          width: '5px',
          height: '5px',
          borderRadius: '50%',
          background: color,
          marginLeft: 'auto',
          flexShrink: 0,
        }}
      />

    </div>
  )
}
