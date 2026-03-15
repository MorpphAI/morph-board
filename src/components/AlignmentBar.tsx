import { useCallback } from 'react'
import { Node } from '@xyflow/react'
import {
  AlignStartVertical,
  AlignCenterHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignHorizontalDistributeCenter,
  AlignVerticalDistributeCenter,
} from 'lucide-react'

type Props = {
  nodes: Node[]
  onAlign: (updates: Record<string, { x: number; y: number }>) => void
}

const nw = (n: Node) => (n.measured?.width as number) ?? (n.style?.width as number) ?? 160
const nh = (n: Node) => (n.measured?.height as number) ?? (n.style?.height as number) ?? 80

export function AlignmentBar({ nodes, onAlign }: Props) {
  const selected = nodes.filter(n => n.selected && n.type !== 'lane')

  const alignLeft = useCallback(() => {
    const sel = nodes.filter(n => n.selected && n.type !== 'lane')
    const minX = Math.min(...sel.map(n => n.position.x))
    const updates: Record<string, { x: number; y: number }> = {}
    sel.forEach(n => { updates[n.id] = { ...n.position, x: minX } })
    onAlign(updates)
  }, [nodes, onAlign])

  const centerH = useCallback(() => {
    const sel = nodes.filter(n => n.selected && n.type !== 'lane')
    const minX = Math.min(...sel.map(n => n.position.x))
    const maxX = Math.max(...sel.map(n => n.position.x + nw(n)))
    const cx = (minX + maxX) / 2
    const updates: Record<string, { x: number; y: number }> = {}
    sel.forEach(n => { updates[n.id] = { ...n.position, x: cx - nw(n) / 2 } })
    onAlign(updates)
  }, [nodes, onAlign])

  const alignRight = useCallback(() => {
    const sel = nodes.filter(n => n.selected && n.type !== 'lane')
    const maxX = Math.max(...sel.map(n => n.position.x + nw(n)))
    const updates: Record<string, { x: number; y: number }> = {}
    sel.forEach(n => { updates[n.id] = { ...n.position, x: maxX - nw(n) } })
    onAlign(updates)
  }, [nodes, onAlign])

  const alignTop = useCallback(() => {
    const sel = nodes.filter(n => n.selected && n.type !== 'lane')
    const minY = Math.min(...sel.map(n => n.position.y))
    const updates: Record<string, { x: number; y: number }> = {}
    sel.forEach(n => { updates[n.id] = { ...n.position, y: minY } })
    onAlign(updates)
  }, [nodes, onAlign])

  const centerV = useCallback(() => {
    const sel = nodes.filter(n => n.selected && n.type !== 'lane')
    const minY = Math.min(...sel.map(n => n.position.y))
    const maxY = Math.max(...sel.map(n => n.position.y + nh(n)))
    const cy = (minY + maxY) / 2
    const updates: Record<string, { x: number; y: number }> = {}
    sel.forEach(n => { updates[n.id] = { ...n.position, y: cy - nh(n) / 2 } })
    onAlign(updates)
  }, [nodes, onAlign])

  const alignBottom = useCallback(() => {
    const sel = nodes.filter(n => n.selected && n.type !== 'lane')
    const maxY = Math.max(...sel.map(n => n.position.y + nh(n)))
    const updates: Record<string, { x: number; y: number }> = {}
    sel.forEach(n => { updates[n.id] = { ...n.position, y: maxY - nh(n) } })
    onAlign(updates)
  }, [nodes, onAlign])

  const distributeH = useCallback(() => {
    const sel = nodes.filter(n => n.selected && n.type !== 'lane')
    if (sel.length < 3) return
    const sorted = [...sel].sort((a, b) => a.position.x - b.position.x)
    const totalW = sorted.reduce((s, n) => s + nw(n), 0)
    const span = sorted[sorted.length - 1].position.x + nw(sorted[sorted.length - 1]) - sorted[0].position.x
    const gap = (span - totalW) / (sorted.length - 1)
    const updates: Record<string, { x: number; y: number }> = {}
    let cursor = sorted[0].position.x
    sorted.forEach(n => {
      updates[n.id] = { ...n.position, x: cursor }
      cursor += nw(n) + gap
    })
    onAlign(updates)
  }, [nodes, onAlign])

  const distributeV = useCallback(() => {
    const sel = nodes.filter(n => n.selected && n.type !== 'lane')
    if (sel.length < 3) return
    const sorted = [...sel].sort((a, b) => a.position.y - b.position.y)
    const totalH = sorted.reduce((s, n) => s + nh(n), 0)
    const span = sorted[sorted.length - 1].position.y + nh(sorted[sorted.length - 1]) - sorted[0].position.y
    const gap = (span - totalH) / (sorted.length - 1)
    const updates: Record<string, { x: number; y: number }> = {}
    let cursor = sorted[0].position.y
    sorted.forEach(n => {
      updates[n.id] = { ...n.position, y: cursor }
      cursor += nh(n) + gap
    })
    onAlign(updates)
  }, [nodes, onAlign])

  if (selected.length < 2) return null

  const btnStyle: React.CSSProperties = {
    width: 28,
    height: 28,
    borderRadius: 6,
    border: 'none',
    background: 'transparent',
    color: '#64748b',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    flexShrink: 0,
  }

  const Separator = () => (
    <div style={{ width: 1, height: 16, background: '#e2e8f0', flexShrink: 0, margin: '0 2px' }} />
  )

  return (
    <div
      style={{
        position: 'absolute',
        top: 12,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 20,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        background: '#ffffff',
        borderRadius: 999,
        padding: 4,
        boxShadow: '0 2px 8px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.06)',
      }}
    >
      <button
        style={btnStyle}
        title="Alinhar esquerda"
        onClick={alignLeft}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; (e.currentTarget as HTMLButtonElement).style.color = '#0f172a' }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = '#64748b' }}
      >
        <AlignStartVertical size={14} />
      </button>
      <button
        style={btnStyle}
        title="Centralizar H"
        onClick={centerH}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; (e.currentTarget as HTMLButtonElement).style.color = '#0f172a' }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = '#64748b' }}
      >
        <AlignCenterHorizontal size={14} />
      </button>
      <button
        style={btnStyle}
        title="Alinhar direita"
        onClick={alignRight}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; (e.currentTarget as HTMLButtonElement).style.color = '#0f172a' }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = '#64748b' }}
      >
        <AlignEndVertical size={14} />
      </button>

      <Separator />

      <button
        style={btnStyle}
        title="Alinhar topo"
        onClick={alignTop}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; (e.currentTarget as HTMLButtonElement).style.color = '#0f172a' }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = '#64748b' }}
      >
        <AlignStartHorizontal size={14} />
      </button>
      <button
        style={btnStyle}
        title="Centralizar V"
        onClick={centerV}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; (e.currentTarget as HTMLButtonElement).style.color = '#0f172a' }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = '#64748b' }}
      >
        <AlignCenterVertical size={14} />
      </button>
      <button
        style={btnStyle}
        title="Alinhar base"
        onClick={alignBottom}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; (e.currentTarget as HTMLButtonElement).style.color = '#0f172a' }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = '#64748b' }}
      >
        <AlignEndHorizontal size={14} />
      </button>

      <Separator />

      <button
        style={btnStyle}
        title="Distribuir H"
        onClick={distributeH}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; (e.currentTarget as HTMLButtonElement).style.color = '#0f172a' }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = '#64748b' }}
      >
        <AlignHorizontalDistributeCenter size={14} />
      </button>
      <button
        style={btnStyle}
        title="Distribuir V"
        onClick={distributeV}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; (e.currentTarget as HTMLButtonElement).style.color = '#0f172a' }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = '#64748b' }}
      >
        <AlignVerticalDistributeCenter size={14} />
      </button>
    </div>
  )
}
