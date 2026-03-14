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
  Minus,
} from 'lucide-react'

type ToolbarProps = {
  onAdd: (type: string, variant?: string) => void
}

type Tool = {
  type: string
  variant?: string
  label: string
  icon: React.ReactNode
  tooltip: string
}

const JOURNEY_TOOLS: Tool[] = [
  {
    type: 'step',
    label: 'Etapa',
    icon: <Footprints size={18} />,
    tooltip: 'Passo da jornada',
  },
  {
    type: 'touchpoint',
    label: 'Canal',
    icon: <Smartphone size={18} />,
    tooltip: 'Touchpoint / canal de contato',
  },
  {
    type: 'emotion',
    label: 'Emoção',
    icon: <SmilePlus size={18} />,
    tooltip: 'Sentimento do cliente',
  },
  {
    type: 'sticky',
    label: 'Insight',
    icon: <StickyNote size={18} />,
    tooltip: 'Post-it de insight',
  },
]

const SHAPE_TOOLS: Tool[] = [
  {
    type: 'shape',
    variant: 'rect',
    label: 'Caixa',
    icon: <Square size={18} />,
    tooltip: 'Retângulo',
  },
  {
    type: 'shape',
    variant: 'circle',
    label: 'Círculo',
    icon: <Circle size={18} />,
    tooltip: 'Círculo / elipse',
  },
  {
    type: 'shape',
    variant: 'diamond',
    label: 'Losango',
    icon: <Diamond size={18} />,
    tooltip: 'Losango / decisão',
  },
  {
    type: 'shape',
    variant: 'hexagon',
    label: 'Hex',
    icon: <Hexagon size={18} />,
    tooltip: 'Hexágono',
  },
  {
    type: 'text',
    label: 'Texto',
    icon: <Type size={18} />,
    tooltip: 'Caixa de texto livre (duplo clique para editar)',
  },
  {
    type: 'arrow',
    label: 'Seta',
    icon: <Minus size={18} />,
    tooltip: 'Seta direcional',
  },
]

export function Toolbar({ onAdd }: ToolbarProps) {
  return (
    <div
      style={{
        width: '68px',
        background: '#ffffff',
        borderRight: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        paddingTop: '12px',
        paddingBottom: '12px',
        gap: '2px',
        flexShrink: 0,
        overflowY: 'auto',
      }}
    >
      {/* Cursor / select (decorative — React Flow handles this) */}
      <ToolButton
        tool={{ type: '', label: 'Mover', icon: <MousePointer2 size={18} />, tooltip: 'Mover / selecionar' }}
        onAdd={() => {}}
        dimmed
      />

      <Divider label="Jornada" />

      {JOURNEY_TOOLS.map((tool) => (
        <ToolButton key={tool.type + (tool.variant ?? '')} tool={tool} onAdd={onAdd} />
      ))}

      <Divider label="Formas" />

      {SHAPE_TOOLS.map((tool) => (
        <ToolButton key={tool.type + (tool.variant ?? '')} tool={tool} onAdd={onAdd} />
      ))}
    </div>
  )
}

function Divider({ label }: { label: string }) {
  return (
    <div
      style={{
        width: '100%',
        padding: '8px 8px 4px',
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
      }}
    >
      <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
      <span style={{ fontSize: '8px', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.08em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
        {label}
      </span>
      <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
    </div>
  )
}

function ToolButton({
  tool,
  onAdd,
  dimmed,
}: {
  tool: Pick<Tool, 'type' | 'variant' | 'label' | 'icon' | 'tooltip'>
  onAdd: (type: string, variant?: string) => void
  dimmed?: boolean
}) {
  return (
    <button
      onClick={() => !dimmed && onAdd(tool.type, tool.variant)}
      title={tool.tooltip}
      style={{
        width: '52px',
        padding: '7px 4px',
        background: 'transparent',
        border: '1px solid transparent',
        borderRadius: '8px',
        cursor: dimmed ? 'default' : 'pointer',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '3px',
        transition: 'background 0.12s, border-color 0.12s',
        opacity: dimmed ? 0.4 : 1,
      }}
      onMouseEnter={(e) => {
        if (dimmed) return
        e.currentTarget.style.background = '#f1f5f9'
        e.currentTarget.style.borderColor = '#e2e8f0'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'transparent'
        e.currentTarget.style.borderColor = 'transparent'
      }}
      onMouseDown={(e) => {
        if (dimmed) return
        e.currentTarget.style.background = '#e2e8f0'
      }}
      onMouseUp={(e) => {
        e.currentTarget.style.background = '#f1f5f9'
      }}
    >
      <span style={{ color: '#334155', lineHeight: 1 }}>{tool.icon}</span>
      <span
        style={{
          fontSize: '9px',
          fontWeight: 600,
          color: '#94a3b8',
          letterSpacing: '0.03em',
          textAlign: 'center',
          lineHeight: 1,
          textTransform: 'uppercase',
        }}
      >
        {tool.label}
      </span>
    </button>
  )
}
