// src/components/modals/QuickConnectMenu.tsx
import { useEffect, useRef, useState } from 'react'
import {
  ChevronDown, Copy, StickyNote, Footprints,
  Square, Circle, Diamond, Hexagon, Type, ArrowRight, Smile,
} from 'lucide-react'
import type { Node } from '@xyflow/react'

// ─── Types & constants ────────────────────────────────────────────────────────
type QCOption = { label: string; type: string; variant?: string; icon: React.ReactNode; color: string }

const QC_JOURNEY: QCOption[] = [
  { label: 'Etapa',    type: 'step',       icon: <Footprints size={13} />, color: '#5B6EF5' },
  { label: 'Canal',    type: 'touchpoint', icon: <Smile size={13} />,      color: '#0ea5e9' },
  { label: 'Post-it',  type: 'sticky',     icon: <StickyNote size={13} />, color: '#f59e0b' },
]
const QC_SHAPES: QCOption[] = [
  { label: 'Caixa',    type: 'shape', variant: 'rect',    icon: <Square size={13} />,     color: '#64748b' },
  { label: 'Círculo',  type: 'shape', variant: 'circle',  icon: <Circle size={13} />,     color: '#64748b' },
  { label: 'Losango',  type: 'shape', variant: 'diamond', icon: <Diamond size={13} />,    color: '#64748b' },
  { label: 'Hexágono', type: 'shape', variant: 'hexagon', icon: <Hexagon size={13} />,    color: '#64748b' },
  { label: 'Texto',    type: 'text',                       icon: <Type size={13} />,       color: '#64748b' },
  { label: 'Seta',     type: 'arrow',                      icon: <ArrowRight size={13} />, color: '#64748b' },
]

// ─── Component ────────────────────────────────────────────────────────────────
export function QuickConnectMenu({
  x, y, sourceNode, onSelect, onClose,
}: {
  x: number; y: number; sourceNode: Node
  onSelect: (type: string, variant?: string, clone?: boolean) => void
  onClose: () => void
}) {
  const ref  = useRef<HTMLDivElement>(null)
  const [showShapes, setShowShapes] = useState(false)

  // Clamp to viewport
  const W = 172, H = 210
  const cx = Math.min(x, window.innerWidth  - W - 8)
  const cy = Math.min(y, window.innerHeight - H - 8)

  useEffect(() => {
    const h  = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as globalThis.Node)) onClose() }
    const hk = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', h)
    window.addEventListener('keydown', hk)
    return () => { document.removeEventListener('mousedown', h); window.removeEventListener('keydown', hk) }
  }, [onClose])

  const row = (opt: QCOption) => (
    <button
      key={opt.type + (opt.variant ?? '')}
      onMouseDown={(e) => { e.stopPropagation(); onSelect(opt.type, opt.variant) }}
      style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 10px', borderRadius: '7px', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left', fontSize: '12px', fontWeight: 500, color: '#334155' }}
      onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
    >
      <span style={{ color: opt.color, display: 'flex', opacity: 0.85 }}>{opt.icon}</span>
      {opt.label}
    </button>
  )

  return (
    <div ref={ref} style={{
      position: 'fixed', left: cx, top: cy, zIndex: 99999, width: `${W}px`,
      background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px',
      padding: '5px', boxShadow: '0 8px 32px rgba(0,0,0,0.13)',
      fontFamily: "'DM Sans', sans-serif",
    }}>
      <p style={{ fontSize: '9px', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '4px 10px 6px', padding: 0 }}>
        Conectar a…
      </p>

      {/* Clone */}
      <button
        onMouseDown={(e) => { e.stopPropagation(); onSelect(sourceNode.type ?? 'step', (sourceNode.data as Record<string,unknown>)?.variant as string | undefined, true) }}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 10px', borderRadius: '7px', border: 'none', background: 'rgba(91,110,245,0.07)', cursor: 'pointer', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#5B6EF5' }}
        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(91,110,245,0.13)')}
        onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(91,110,245,0.07)')}
      >
        <Copy size={13} style={{ opacity: 0.75 }} />
        Clonar atual
      </button>

      <div style={{ height: '1px', background: '#e2e8f0', margin: '4px 0' }} />

      {/* Journey items */}
      {QC_JOURNEY.map(row)}

      <div style={{ height: '1px', background: '#e2e8f0', margin: '4px 0' }} />

      {/* Shapes submenu trigger */}
      <div style={{ position: 'relative' }}>
        <button
          onMouseEnter={() => setShowShapes(true)}
          onMouseLeave={() => setShowShapes(false)}
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', borderRadius: '7px', border: 'none', background: showShapes ? '#f1f5f9' : 'transparent', cursor: 'pointer', fontSize: '12px', fontWeight: 500, color: '#334155' }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Square size={13} color="#64748b" style={{ opacity: 0.85 }} />
            Formas
          </span>
          <ChevronDown size={11} color="#94a3b8" style={{ transform: 'rotate(-90deg)' }} />
        </button>

        {showShapes && (
          <div
            onMouseEnter={() => setShowShapes(true)}
            onMouseLeave={() => setShowShapes(false)}
            style={{
              position: 'absolute', left: `${W + 4}px`, top: 0, zIndex: 100000,
              width: '140px', background: '#ffffff', border: '1px solid #e2e8f0',
              borderRadius: '10px', padding: '5px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.13)',
            }}
          >
            {QC_SHAPES.map(row)}
          </div>
        )}
      </div>
    </div>
  )
}
