import { useState } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { getIcon } from '../lib/icons'
import { StepModal } from './StepModal'

type StepData = {
  title: string
  description: string
  icon: string
  attachments?: string[]
}

export function StepNode({ id, data, selected, isConnectable }: NodeProps) {
  const { title, description, icon = 'Flag' } = data as StepData
  const [modalOpen, setModalOpen] = useState(false)
  const Icon = getIcon(icon)

  return (
    <>
      <div
        onDoubleClick={() => setModalOpen(true)}
        style={{
          background: '#ffffff',
          border: `1.5px solid ${selected ? '#5B6EF5' : '#e2e8f0'}`,
          borderRadius: '12px',
          padding: '11px 14px',
          minWidth: '190px',
          maxWidth: '210px',
          boxShadow: selected
            ? '0 0 0 3px rgba(91,110,245,0.15), 0 4px 12px rgba(0,0,0,0.08)'
            : '0 1px 3px rgba(0,0,0,0.07), 0 1px 2px rgba(0,0,0,0.04)',
          transition: 'border-color 0.15s, box-shadow 0.15s',
          cursor: 'default',
          position: 'relative',
        }}
        title="Duplo clique para editar"
      >
        <Handle type="source" position={Position.Top}    id="top"    isConnectable={isConnectable} style={{ top: -6 }} />
        <Handle type="source" position={Position.Right}  id="right"  isConnectable={isConnectable} style={{ right: -6 }} />
        <Handle type="source" position={Position.Bottom} id="bottom" isConnectable={isConnectable} style={{ bottom: -6 }} />
        <Handle type="source" position={Position.Left}   id="left"   isConnectable={isConnectable} style={{ left: -6 }} />

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
          <div
            style={{
              flexShrink: 0,
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'rgba(91,110,245,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon size={16} color="#5B6EF5" />
          </div>

          <div style={{ minWidth: 0 }}>
            <p style={{ fontSize: '13px', fontWeight: 600, color: '#0f172a', lineHeight: '1.3', marginBottom: '3px' }}>
              {title}
            </p>
            <p style={{ fontSize: '11px', color: '#64748b', lineHeight: '1.4' }}>
              {description || <span style={{ color: '#cbd5e1', fontStyle: 'italic' }}>Sem descrição</span>}
            </p>
          </div>
        </div>

        {/* Attachments badge */}
        {(data as StepData).attachments?.length ? (
          <div style={{
            position: 'absolute', top: '6px', right: '8px',
            fontSize: '9px', fontWeight: 700, color: '#5B6EF5',
            background: 'rgba(91,110,245,0.1)', borderRadius: '4px', padding: '1px 5px',
          }}>
            📎 {(data as StepData).attachments!.length}
          </div>
        ) : null}
      </div>

      {modalOpen && (
        <StepModal
          nodeId={id}
          data={data as StepData}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  )
}
