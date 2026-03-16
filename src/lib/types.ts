// src/lib/types.ts
import type React from 'react'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export function buildNodeData(type: string, variant?: string): Record<string, unknown> {
  switch (type) {
    case 'step':       return { title: 'Nova Etapa', description: 'Descrição da etapa', icon: 'Flag' }
    case 'emotion':    return { iconName: 'Meh', label: 'Neutro', value: 3 }
    case 'touchpoint': return { label: 'Canal', iconName: 'Smartphone', color: '#5B6EF5' }
    case 'sticky':     return { text: 'Duplo clique para editar...', color: '#fef08a' }
    case 'shape':      return { variant: variant ?? 'rect', color: '#5B6EF5', label: '' }
    case 'text':       return { text: 'Duplo clique para editar', color: '#0f172a', fontSize: 14 }
    case 'arrow':      return { color: '#5B6EF5', direction: 'right' }
    case 'lane':       return { label: 'Nova Faixa', color: '#5B6EF5', interactive: true }
    default:           return {}
  }
}

export function buildNodeStyle(type: string): React.CSSProperties | undefined {
  if (type === 'shape')  return { width: 120, height: 80 }
  if (type === 'text')   return { width: 180, height: 60 }
  if (type === 'arrow')  return { width: 140, height: 36 }
  if (type === 'sticky') return { width: 155, height: 155 }
  if (type === 'lane')   return { width: 1200, height: 160 }
  return undefined
}
