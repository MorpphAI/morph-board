import { type NodeProps } from '@xyflow/react'

type LaneData = {
  label: string
  color: string
}

export function LaneNode({ data }: NodeProps) {
  const { label, color } = data as LaneData

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        pointerEvents: 'none',
        background: `${color}0d`,
        borderTop: `1px solid ${color}30`,
        borderBottom: `1px solid ${color}30`,
      }}
    >
      {/* Left color stripe */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: '3px',
          background: color,
          opacity: 0.5,
        }}
      />

      {/* Lane label */}
      <div
        style={{
          position: 'absolute',
          left: '16px',
          top: '50%',
          transform: 'translateY(-50%)',
        }}
      >
        <span
          style={{
            color,
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            opacity: 0.8,
          }}
        >
          {label}
        </span>
      </div>
    </div>
  )
}
