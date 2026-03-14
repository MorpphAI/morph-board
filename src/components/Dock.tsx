import {
  MousePointer2,
  Square,
  Circle,
  Diamond,
  Hexagon,
  Type,
  StickyNote,
  Footprints,
  Smartphone,
  SmilePlus,
  ArrowRight,
} from 'lucide-react'

type DockProps = {
  onAdd: (type: string, variant?: string) => void
}

type DockTool = {
  type: string
  variant?: string
  label: string
  icon: React.ReactNode
  tooltip: string
  dimmed?: boolean
}

const TOOL_GROUPS: { label: string; tools: DockTool[] }[] = [
  {
    label: '',
    tools: [
      { type: '', label: 'Mover', icon: <MousePointer2 size={16} />, tooltip: 'Mover / selecionar', dimmed: true },
    ],
  },
  {
    label: 'Jornada',
    tools: [
      { type: 'step',       label: 'Etapa',   icon: <Footprints size={16} />, tooltip: 'Etapa da jornada' },
      { type: 'touchpoint', label: 'Canal',   icon: <Smartphone size={16} />, tooltip: 'Touchpoint / canal de contato' },
      { type: 'emotion',    label: 'Emoção',   icon: <SmilePlus  size={16} />, tooltip: 'Sentimento do cliente' },
      { type: 'sticky',     label: 'Post-it', icon: <StickyNote size={16} />, tooltip: 'Post-it de insight' },
    ],
  },
  {
    label: 'Formas',
    tools: [
      { type: 'shape', variant: 'rect',    label: 'Caixa',   icon: <Square   size={16} />, tooltip: 'Retângulo' },
      { type: 'shape', variant: 'circle',  label: 'Círculo', icon: <Circle   size={16} />, tooltip: 'Círculo' },
      { type: 'shape', variant: 'diamond', label: 'Losango', icon: <Diamond  size={16} />, tooltip: 'Losango / decisão' },
      { type: 'shape', variant: 'hexagon', label: 'Hex',     icon: <Hexagon  size={16} />, tooltip: 'Hexágono' },
      { type: 'text',                      label: 'Texto',   icon: <Type     size={16} />, tooltip: 'Texto livre (duplo clique para editar)' },
      { type: 'arrow',                     label: 'Seta',    icon: <ArrowRight size={16} />, tooltip: 'Seta direcional (duplo clique para girar)' },
    ],
  },
]

export function Dock({ onAdd }: DockProps) {
  return (
    <div
      style={{
        position: 'absolute',
        bottom: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 10,
        display: 'flex',
        alignItems: 'center',
        gap: '0',
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '14px',
        padding: '5px 8px',
        boxShadow: '0 4px 24px rgba(0,0,0,0.09), 0 1px 4px rgba(0,0,0,0.06)',
        userSelect: 'none',
      }}
    >
      {TOOL_GROUPS.map((group, gi) => (
        <div key={gi} style={{ display: 'flex', alignItems: 'center', gap: '0' }}>
          {/* Group label + tools */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0' }}>
            {group.label && (
              <span
                style={{
                  fontSize: '8px',
                  fontWeight: 700,
                  color: '#94a3b8',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  padding: '0 4px 0 8px',
                  alignSelf: 'center',
                }}
              >
                {group.label}
              </span>
            )}
            {group.tools.map((tool) => (
              <DockItem key={tool.type + (tool.variant ?? '')} tool={tool} onAdd={onAdd} />
            ))}
          </div>

          {/* Divider between groups */}
          {gi < TOOL_GROUPS.length - 1 && (
            <div
              style={{
                width: '1px',
                height: '28px',
                background: '#e2e8f0',
                margin: '0 6px',
                flexShrink: 0,
              }}
            />
          )}
        </div>
      ))}
    </div>
  )
}

function DockItem({
  tool,
  onAdd,
}: {
  tool: DockTool
  onAdd: (type: string, variant?: string) => void
}) {
  return (
    <button
      onClick={() => !tool.dimmed && onAdd(tool.type, tool.variant)}
      title={tool.tooltip}
      style={{
        width: '48px',
        height: '48px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '3px',
        background: 'transparent',
        border: '1px solid transparent',
        borderRadius: '9px',
        cursor: tool.dimmed ? 'default' : 'pointer',
        opacity: tool.dimmed ? 0.3 : 1,
        transition: 'background 0.12s, border-color 0.12s',
        flexShrink: 0,
      }}
      onMouseEnter={(e) => {
        if (tool.dimmed) return
        e.currentTarget.style.background = '#f1f5f9'
        e.currentTarget.style.borderColor = '#e2e8f0'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'transparent'
        e.currentTarget.style.borderColor = 'transparent'
      }}
      onMouseDown={(e) => {
        if (tool.dimmed) return
        e.currentTarget.style.background = '#e9edf3'
      }}
      onMouseUp={(e) => {
        e.currentTarget.style.background = '#f1f5f9'
      }}
    >
      <span style={{ color: '#475569', lineHeight: 1 }}>{tool.icon}</span>
      <span
        style={{
          fontSize: '8px',
          fontWeight: 600,
          color: '#94a3b8',
          letterSpacing: '0.03em',
          textTransform: 'uppercase',
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {tool.label}
      </span>
    </button>
  )
}
