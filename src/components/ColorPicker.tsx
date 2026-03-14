// Post-it colors first, then design/shape colors
const SWATCHES = [
  '#fef08a', // post-it yellow
  '#fda4af', // post-it pink
  '#bfdbfe', // post-it blue
  '#bbf7d0', // post-it green
  '#fed7aa', // post-it orange
  '#ddd6fe', // post-it purple
  '#5B6EF5', // Morph
  '#0ea5e9', // Sky
  '#10b981', // Emerald
  '#f43f5e', // Rose
  '#1e293b', // Dark slate
]

type ColorPickerProps = {
  value: string
  onChange: (color: string) => void
}

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <div
      className="nodrag nopan"
      style={{
        position: 'absolute',
        top: '-52px',
        left: '50%',
        transform: 'translateX(-50%)',
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '6px 8px',
        display: 'flex',
        gap: '5px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
        zIndex: 9999,
        pointerEvents: 'all',
        whiteSpace: 'nowrap',
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {SWATCHES.map((color) => (
        <button
          key={color}
          onClick={(e) => { e.stopPropagation(); onChange(color) }}
          style={{
            width: '18px',
            height: '18px',
            borderRadius: '50%',
            background: color,
            border: value === color ? '2.5px solid #0f172a' : '1.5px solid rgba(0,0,0,0.12)',
            cursor: 'pointer',
            transition: 'transform 0.1s',
            flexShrink: 0,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.25)')}
          onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
        />
      ))}
    </div>
  )
}
