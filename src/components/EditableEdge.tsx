import { useCallback } from 'react'
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getStraightPath,
  getSmoothStepPath,
  useReactFlow,
  MarkerType,
  type EdgeProps,
} from '@xyflow/react'
import { Minus, Trash2 } from 'lucide-react'

export type EdgeData = {
  edgeType: 'straight' | 'bezier' | 'smoothstep'
  lineStyle: 'solid' | 'dashed' | 'dotted'
  color: string
  strokeWidth: number
  animated?: boolean
}

const EDGE_COLORS = [
  '#5B6EF5', '#0ea5e9', '#10b981', '#f43f5e', '#f59e0b', '#8b5cf6', '#64748b', '#1e293b',
]

function getDashArray(style: string, width: number): string | undefined {
  if (style === 'dashed') return `${width * 4} ${width * 2.5}`
  if (style === 'dotted') return `${width} ${width * 3}`
  return undefined
}

// ─── Edge Toolbar ─────────────────────────────────────────────────────────────
function EdgeToolbar({
  id,
  data,
  labelX,
  labelY,
}: {
  id: string
  data: EdgeData
  labelX: number
  labelY: number
}) {
  const { setEdges, deleteElements, getEdge } = useReactFlow()

  const update = useCallback(
    (updates: Partial<EdgeData>) => {
      setEdges((eds) =>
        eds.map((e) => {
          if (e.id !== id) return e
          const next = { ...(e.data as EdgeData), ...updates }
          return {
            ...e,
            data: next,
            markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: next.color },
          }
        })
      )
    },
    [id, setEdges]
  )

  const { edgeType, lineStyle, color, strokeWidth } = data

  const TYPE_BTNS: { value: EdgeData['edgeType']; label: string; icon: React.ReactNode }[] = [
    {
      value: 'straight',
      label: 'Reta',
      icon: (
        <svg width="16" height="10" viewBox="0 0 16 10">
          <line x1="1" y1="5" x2="15" y2="5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      value: 'bezier',
      label: 'Curva',
      icon: (
        <svg width="16" height="10" viewBox="0 0 16 10">
          <path d="M 1 8 C 4 8, 12 2, 15 2" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      value: 'smoothstep',
      label: 'Suave',
      icon: (
        <svg width="16" height="10" viewBox="0 0 16 10">
          <path d="M 1 8 L 8 8 L 8 2 L 15 2" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
  ]

  const STYLE_BTNS: { value: EdgeData['lineStyle']; icon: React.ReactNode }[] = [
    {
      value: 'solid',
      icon: (
        <svg width="18" height="8" viewBox="0 0 18 8">
          <line x1="1" y1="4" x2="17" y2="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      value: 'dashed',
      icon: (
        <svg width="18" height="8" viewBox="0 0 18 8">
          <line x1="1" y1="4" x2="17" y2="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="5 3" />
        </svg>
      ),
    },
    {
      value: 'dotted',
      icon: (
        <svg width="18" height="8" viewBox="0 0 18 8">
          <line x1="1" y1="4" x2="17" y2="4" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 4" />
        </svg>
      ),
    },
  ]

  return (
    <div
      className="nodrag nopan"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'absolute',
        transform: `translate(-50%, -100%) translate(${labelX}px, ${labelY - 10}px)`,
        pointerEvents: 'all',
        display: 'flex',
        alignItems: 'center',
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '3px 4px',
        gap: '1px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1), 0 1px 4px rgba(0,0,0,0.06)',
        zIndex: 1000,
        userSelect: 'none',
      }}
    >
      {/* ── Line type ── */}
      {TYPE_BTNS.map((btn) => (
        <ToolBtn
          key={btn.value}
          active={edgeType === btn.value}
          title={btn.label}
          onClick={() => update({ edgeType: btn.value })}
        >
          {btn.icon}
        </ToolBtn>
      ))}

      <Divider />

      {/* ── Line style ── */}
      {STYLE_BTNS.map((btn) => (
        <ToolBtn
          key={btn.value}
          active={lineStyle === btn.value}
          title={btn.value}
          onClick={() => update({ lineStyle: btn.value })}
        >
          {btn.icon}
        </ToolBtn>
      ))}

      <Divider />

      {/* ── Color swatches ── */}
      {EDGE_COLORS.map((c) => (
        <button
          key={c}
          title={c}
          onClick={() => update({ color: c })}
          style={{
            width: '14px',
            height: '14px',
            borderRadius: '50%',
            background: c,
            border: color === c ? '2.5px solid #0f172a' : '1.5px solid rgba(0,0,0,0.1)',
            cursor: 'pointer',
            margin: '0 1px',
            flexShrink: 0,
            transition: 'transform 0.1s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.3)')}
          onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
        />
      ))}

      <Divider />

      {/* ── Stroke width ── */}
      {([1, 2, 3] as const).map((w) => (
        <ToolBtn
          key={w}
          active={strokeWidth === w}
          title={`${w}px`}
          onClick={() => update({ strokeWidth: w })}
        >
          <svg width="14" height="10" viewBox="0 0 14 10">
            <line x1="1" y1="5" x2="13" y2="5" stroke="currentColor" strokeWidth={w + 0.5} strokeLinecap="round" />
          </svg>
        </ToolBtn>
      ))}

      <Divider />

      {/* ── Delete ── */}
      <ToolBtn
        active={false}
        danger
        title="Deletar conexão"
        onClick={() => deleteElements({ edges: [{ id }] })}
      >
        <Trash2 size={12} />
      </ToolBtn>
    </div>
  )
}

function ToolBtn({
  active,
  danger,
  title,
  onClick,
  children,
}: {
  active: boolean
  danger?: boolean
  title: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      style={{
        width: '26px',
        height: '26px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '6px',
        border: 'none',
        background: active ? '#5B6EF5' : 'transparent',
        color: active ? '#ffffff' : danger ? '#ef4444' : '#475569',
        cursor: 'pointer',
        flexShrink: 0,
        transition: 'background 0.12s, color 0.12s',
      }}
      onMouseEnter={(e) => {
        if (!active) e.currentTarget.style.background = danger ? '#fee2e2' : '#f1f5f9'
      }}
      onMouseLeave={(e) => {
        if (!active) e.currentTarget.style.background = 'transparent'
      }}
    >
      {children}
    </button>
  )
}

function Divider() {
  return (
    <div
      style={{
        width: '1px',
        height: '20px',
        background: '#e2e8f0',
        flexShrink: 0,
        margin: '0 3px',
      }}
    />
  )
}

// ─── Editable Edge ────────────────────────────────────────────────────────────
export function EditableEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
  markerEnd,
}: EdgeProps) {
  const {
    edgeType = 'smoothstep',
    lineStyle = 'solid',
    color = '#94a3b8',
    strokeWidth = 1.5,
    animated = false,
  } = (data ?? {}) as Partial<EdgeData>

  const pathArgs = { sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition }

  const [edgePath, labelX, labelY] =
    edgeType === 'straight'
      ? getStraightPath({ sourceX, sourceY, targetX, targetY })
      : edgeType === 'bezier'
      ? getBezierPath(pathArgs)
      : getSmoothStepPath({ ...pathArgs, borderRadius: 8 })

  const dasharray = getDashArray(lineStyle, strokeWidth)

  return (
    <>
      {/* Selected glow — wide semi-transparent path rendered first (behind) */}
      {selected && (
        <BaseEdge
          path={edgePath}
          style={{
            stroke: color,
            strokeWidth: strokeWidth + 8,
            strokeOpacity: 0.18,
            strokeLinecap: 'round',
            pointerEvents: 'none',
          }}
        />
      )}

      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        interactionWidth={24}
        style={{
          stroke: color,
          strokeWidth: selected ? strokeWidth + 0.5 : strokeWidth,
          strokeDasharray: dasharray,
          strokeLinecap: 'round',
          animation: animated && lineStyle === 'solid'
            ? 'edgedash 0.6s linear infinite'
            : undefined,
        }}
      />

      {selected && data && (
        <EdgeLabelRenderer>
          <EdgeToolbar
            id={id}
            data={data as EdgeData}
            labelX={labelX}
            labelY={labelY}
          />
        </EdgeLabelRenderer>
      )}
    </>
  )
}
