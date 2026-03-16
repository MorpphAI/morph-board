import { useState, useEffect } from 'react'
import { X } from 'lucide-react'

export function BoardSettingsModal({
  boardName, onRename, onClose,
}: {
  boardName: string
  onRename: (name: string) => void
  onClose: () => void
}) {
  const [name, setName]         = useState(boardName)
  const [desc, setDesc]         = useState('')
  const [access, setAccess]     = useState<'private' | 'team' | 'public'>('private')

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const save = () => {
    if (name.trim()) onRename(name.trim())
    onClose()
  }

  const accessOptions: { value: 'private' | 'team' | 'public'; label: string; desc: string }[] = [
    { value: 'private', label: 'Privado', desc: 'Só você tem acesso' },
    { value: 'team',    label: 'Time',    desc: 'Todos no workspace' },
    { value: 'public',  label: 'Público', desc: 'Qualquer pessoa com o link' },
  ]

  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: '460px', background: '#fff', borderRadius: '18px', padding: '28px', boxShadow: '0 24px 80px rgba(0,0,0,0.18)', fontFamily: "'DM Sans', sans-serif" }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', margin: 0 }}>Configurações do quadro</h2>
          <button onClick={onClose} style={{ width: '30px', height: '30px', border: '1px solid #e2e8f0', borderRadius: '8px', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#fee2e2'; e.currentTarget.style.color = '#ef4444' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#94a3b8' }}>
            <X size={14} />
          </button>
        </div>

        {/* Name */}
        <label style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '5px' }}>
          Nome do quadro
        </label>
        <input
          value={name} onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') save() }}
          aria-label="Nome do quadro"
          style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: '9px', outline: 'none', fontSize: '14px', color: '#0f172a', fontFamily: 'inherit', background: '#fafafa', boxSizing: 'border-box', marginBottom: '16px' }}
          onFocus={(e) => (e.target.style.borderColor = '#5B6EF5')}
          onBlur={(e) => (e.target.style.borderColor = '#e2e8f0')}
        />

        {/* Description */}
        <label style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '5px' }}>
          Descrição <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(opcional)</span>
        </label>
        <textarea
          value={desc} onChange={(e) => setDesc(e.target.value)}
          placeholder="Ex: Jornada de onboarding para novos clientes contábeis"
          aria-label="Descrição do quadro"
          rows={2}
          style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: '9px', outline: 'none', fontSize: '13px', color: '#0f172a', fontFamily: 'inherit', background: '#fafafa', boxSizing: 'border-box', resize: 'none', marginBottom: '16px' }}
          onFocus={(e) => (e.target.style.borderColor = '#5B6EF5')}
          onBlur={(e) => (e.target.style.borderColor = '#e2e8f0')}
        />

        {/* Access */}
        <label style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '8px' }}>
          Acesso
        </label>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '22px' }}>
          {accessOptions.map((opt) => (
            <button key={opt.value} onClick={() => setAccess(opt.value)} style={{
              flex: 1, padding: '8px 10px', borderRadius: '9px', cursor: 'pointer', textAlign: 'left',
              border: `1.5px solid ${access === opt.value ? '#5B6EF5' : '#e2e8f0'}`,
              background: access === opt.value ? 'rgba(91,110,245,0.06)' : '#fafafa',
              transition: 'border-color 0.12s, background 0.12s',
            }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: access === opt.value ? '#5B6EF5' : '#334155', marginBottom: '2px' }}>{opt.label}</div>
              <div style={{ fontSize: '10px', color: '#94a3b8', lineHeight: 1.3 }}>{opt.desc}</div>
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button onClick={onClose} style={{ padding: '8px 16px', border: '1px solid #e2e8f0', borderRadius: '8px', background: 'transparent', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: '#475569' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#f1f5f9')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
            Cancelar
          </button>
          <button onClick={save} style={{ padding: '8px 18px', border: 'none', borderRadius: '8px', background: '#5B6EF5', color: 'white', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#4356E8')}
            onMouseLeave={(e) => (e.currentTarget.style.background = '#5B6EF5')}>
            Salvar
          </button>
        </div>
      </div>
    </div>
  )
}
