import { useEffect, useRef } from 'react'

export type ContextMenuItem =
  | { type: 'action'; label: string; icon?: React.ReactNode; shortcut?: string; danger?: boolean; onClick: () => void }
  | { type: 'separator' }

type Props = {
  x: number
  y: number
  items: ContextMenuItem[]
  onClose: () => void
}

export function ContextMenu({ x, y, items, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  // Close on outside click or Escape
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as globalThis.Node)) onClose()
    }
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', handleClick)
    window.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      window.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  // Clamp to viewport
  const menuWidth  = 200
  const menuHeight = items.length * 32 + 16
  const clampedX   = Math.min(x, window.innerWidth  - menuWidth  - 8)
  const clampedY   = Math.min(y, window.innerHeight - menuHeight - 8)

  return (
    <div
      ref={ref}
      style={{
        position: 'fixed',
        left: clampedX,
        top: clampedY,
        zIndex: 99999,
        minWidth: `${menuWidth}px`,
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '5px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.13), 0 2px 8px rgba(0,0,0,0.07)',
        fontFamily: "'DM Sans', ui-sans-serif, sans-serif",
        userSelect: 'none',
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map((item, i) => {
        if (item.type === 'separator') {
          return <div key={i} style={{ height: '1px', background: '#e2e8f0', margin: '4px 0' }} />
        }
        return (
          <button
            key={i}
            onClick={() => { item.onClick(); onClose() }}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: '8px',
              padding: '6px 10px', borderRadius: '7px', border: 'none',
              background: 'transparent', cursor: 'pointer', textAlign: 'left',
              fontSize: '13px', fontWeight: 500,
              color: item.danger ? '#ef4444' : '#334155',
              justifyContent: 'space-between',
              transition: 'background 0.08s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = item.danger ? '#fee2e2' : '#f1f5f9'
            }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {item.icon && <span style={{ opacity: 0.7, display: 'flex' }}>{item.icon}</span>}
              {item.label}
            </span>
            {item.shortcut && (
              <kbd style={{
                fontSize: '10px', color: '#94a3b8', fontFamily: 'inherit',
                background: '#f8fafc', border: '1px solid #e2e8f0',
                borderRadius: '4px', padding: '1px 5px',
              }}>
                {item.shortcut}
              </kbd>
            )}
          </button>
        )
      })}
    </div>
  )
}
