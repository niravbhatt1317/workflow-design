const STEP_TYPES = [
  {
    type: 'condition',
    label: 'Add condition',
    description: 'Filter which events trigger actions',
    color: 'text-amber-600',
    bg: 'hover:bg-amber-50',
    dot: 'bg-amber-400',
  },
  {
    type: 'action',
    label: 'Add action',
    description: 'Define what happens',
    color: 'text-green-600',
    bg: 'hover:bg-green-50',
    dot: 'bg-green-500',
  },
  {
    type: 'otherwise',
    label: 'Add Otherwise branch',
    description: 'What happens when conditions are not met',
    color: 'text-purple-600',
    bg: 'hover:bg-purple-50',
    dot: 'bg-purple-400',
    conditional: true,
  },
]

export default function AddStepMenu({ canAddOtherwise, onAdd, onCancel }) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-1 max-w-xs">
      <p className="text-xs text-gray-400 px-2 py-1.5 font-medium">Decide what happens next</p>
      {STEP_TYPES.map(s => {
        if (s.conditional && !canAddOtherwise) return null
        return (
          <button
            key={s.type}
            onClick={() => onAdd(s.type)}
            className={`w-full flex items-center gap-3 px-2 py-2 rounded-md transition-colors text-left ${s.bg}`}
          >
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${s.dot}`} />
            <div>
              <p className={`text-xs font-medium ${s.color}`}>{s.label}</p>
              <p className="text-xs text-gray-400">{s.description}</p>
            </div>
          </button>
        )
      })}
      <button
        onClick={onCancel}
        className="w-full text-xs text-gray-400 hover:text-gray-600 text-center py-1.5 transition-colors"
      >Cancel</button>
    </div>
  )
}
