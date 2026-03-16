import { useRef, useState, useEffect } from 'react'
import { Image, FileJson, Link2, Check } from 'lucide-react'

export function ShareDropdown({ onClose, onExportJson, onExportPng }: {
  onClose: () => void
  onExportJson: () => void
  onExportPng: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as globalThis.Node)) onClose() }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [onClose])

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) }).catch(() => {})
  }

  const itemStyle: React.CSSProperties = {
    width: '100%', display: 'flex', alignItems: 'center', gap: '10px',
    padding: '8px 10px', borderRadius: '8px', border: 'none',
    background: 'transparent', cursor: 'pointer', textAlign: 'left', fontSize: '13px', color: '#334155',
  }

  return (
    <div ref={ref} style={{
      position: 'absolute', top: '42px', right: 0, zIndex: 1000,
      width: '220px', background: '#fff', border: '1px solid #e2e8f0',
      borderRadius: '12px', padding: '6px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
      fontFamily: "'DM Sans', sans-serif",
    }}>
      <p style={{ fontSize: '9px', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '4px 10px 6px', padding: 0 }}>Exportar</p>
      <button style={itemStyle}
        onClick={() => { onExportPng(); onClose() }}
        onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
        <Image size={14} color="#64748b" />
        <div>
          <div style={{ fontWeight: 600, fontSize: '12px' }}>Imagem PNG</div>
          <div style={{ fontSize: '10px', color: '#94a3b8' }}>Captura do canvas atual</div>
        </div>
      </button>
      <button style={itemStyle}
        onClick={() => { onExportJson(); onClose() }}
        onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
        <FileJson size={14} color="#64748b" />
        <div>
          <div style={{ fontWeight: 600, fontSize: '12px' }}>Arquivo JSON</div>
          <div style={{ fontSize: '10px', color: '#94a3b8' }}>Dados brutos do board</div>
        </div>
      </button>

      <div style={{ height: '1px', background: '#e2e8f0', margin: '4px 0' }} />
      <p style={{ fontSize: '9px', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '4px 10px 6px', padding: 0 }}>Compartilhar</p>
      <button style={itemStyle}
        onClick={copyLink}
        onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
        {copied ? <Check size={14} color="#10b981" /> : <Link2 size={14} color="#64748b" />}
        <div>
          <div style={{ fontWeight: 600, fontSize: '12px', color: copied ? '#10b981' : '#334155' }}>{copied ? 'Link copiado!' : 'Copiar link'}</div>
          <div style={{ fontSize: '10px', color: '#94a3b8' }}>Compartilhar via URL</div>
        </div>
      </button>
    </div>
  )
}
