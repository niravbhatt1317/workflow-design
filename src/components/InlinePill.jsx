// Inline filter pill shown in trigger/condition sentences
export default function InlinePill({ label, onRemove, onClick, variant = 'blue' }) {
  const styles = {
    blue:   'bg-blue-50 text-blue-700 border-blue-200',
    amber:  'bg-amber-50 text-amber-700 border-amber-200',
    green:  'bg-green-50 text-green-700 border-green-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    token:  'bg-indigo-50 text-indigo-700 border-indigo-200',
  }

  return (
    <span
      onClick={onClick}
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-xs font-medium cursor-pointer select-none ${styles[variant] ?? styles.blue}`}
    >
      {label}
      {onRemove && (
        <button
          onClick={e => { e.stopPropagation(); onRemove() }}
          className="ml-0.5 opacity-50 hover:opacity-100 leading-none"
        >×</button>
      )}
    </span>
  )
}
