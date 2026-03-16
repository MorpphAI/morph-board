import { useState, useEffect } from 'react'
import { X, LayoutTemplate } from 'lucide-react'
import { TEMPLATES, type TemplateId } from '../../lib/templates'
import { getIcon } from '../../lib/icons'

export function TemplatePicker({ onSelect, onCancel }: {
  onSelect: (id: TemplateId, name: string) => void
  onCancel: () => void
}) {
  const [selected, setSelected] = useState<TemplateId>('onboarding')
  const [name, setName]         = useState(TEMPLATES[0].name)

  useEffect(() => {
    const t = TEMPLATES.find((t) => t.id === selected)
    if (t) setName(t.name)
  }, [selected])

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onCancel])

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px',
      }}
      onClick={onCancel}
    >
      <div onClick={(e) => e.stopPropagation()} style={{
        width: '100%', maxWidth: '540px', background: '#ffffff',
        borderRadius: '18px', padding: '28px',
        boxShadow: '0 24px 80px rgba(0,0,0,0.18), 0 4px 16px rgba(0,0,0,0.08)',
        fontFamily: "'DM Sans', sans-serif",
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0f172a', margin: 0 }}>Novo Board</h2>
            <p style={{ fontSize: '13px', color: '#64748b', margin: '3px 0 0' }}>Escolha um template para começar</p>
          </div>
          <button onClick={onCancel} style={{
            width: '32px', height: '32px', border: '1px solid #e2e8f0', borderRadius: '8px',
            background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#fee2e2'; e.currentTarget.style.color = '#ef4444' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#94a3b8' }}>
            <X size={15} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
          {TEMPLATES.map((t) => {
            const active = selected === t.id
            const Icon   = getIcon(t.iconName)
            return (
              <button key={t.id} onClick={() => setSelected(t.id)} style={{
                display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '8px',
                padding: '14px',
                background: active ? `${t.color}0f` : '#f8fafc',
                border: `1.5px solid ${active ? t.color : '#e2e8f0'}`,
                borderRadius: '12px', cursor: 'pointer', textAlign: 'left',
                transition: 'border-color 0.12s, background 0.12s',
              }}
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = '#f1f5f9' }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = '#f8fafc' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '9px', background: `${t.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={18} color={t.color} />
                </div>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', lineHeight: 1.3 }}>{t.name}</span>
                <span style={{ fontSize: '11px', color: '#64748b', lineHeight: 1.4 }}>{t.description}</span>
              </button>
            )
          })}
        </div>

        <div style={{ marginBottom: '18px' }}>
          <label htmlFor="board-name" style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>
            Nome do board
          </label>
          <input
            id="board-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) onSelect(selected, name.trim()) }}
            placeholder="Ex: Jornada de Renovação"
            style={{
              width: '100%', padding: '9px 12px',
              border: '1.5px solid #e2e8f0', borderRadius: '9px',
              outline: 'none', fontSize: '14px', color: '#0f172a',
              fontFamily: 'inherit', background: '#fafafa', boxSizing: 'border-box',
              transition: 'border-color 0.15s',
            }}
            onFocus={(e) => (e.target.style.borderColor = '#5B6EF5')}
            onBlur={(e) => (e.target.style.borderColor = '#e2e8f0')}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button onClick={onCancel} style={{
            padding: '9px 18px', border: '1px solid #e2e8f0', borderRadius: '9px',
            background: 'transparent', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: '#475569',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
            Cancelar
          </button>
          <button
            onClick={() => name.trim() && onSelect(selected, name.trim())}
            disabled={!name.trim()}
            style={{
              padding: '9px 20px', border: 'none', borderRadius: '9px',
              background: name.trim() ? '#5B6EF5' : '#e2e8f0',
              color: name.trim() ? 'white' : '#94a3b8',
              cursor: name.trim() ? 'pointer' : 'default',
              fontSize: '13px', fontWeight: 600,
              display: 'flex', alignItems: 'center', gap: '6px',
            }}
            onMouseEnter={(e) => { if (name.trim()) e.currentTarget.style.background = '#4356E8' }}
            onMouseLeave={(e) => { if (name.trim()) e.currentTarget.style.background = '#5B6EF5' }}>
            <LayoutTemplate size={13} />
            Criar Board
          </button>
        </div>
      </div>
    </div>
  )
}
