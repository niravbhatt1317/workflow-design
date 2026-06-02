// Colored dot indicator for step type
const TYPE_STYLES = {
  trigger:   'bg-blue-500',
  condition: 'bg-amber-400',
  action:    'bg-green-500',
  otherwise: 'bg-purple-400',
  filter:    'bg-amber-400',
}

export default function StepDot({ type, size = 'md' }) {
  const sizeClass = size === 'sm' ? 'w-2 h-2' : 'w-2.5 h-2.5'
  return (
    <span className={`inline-block rounded-full flex-shrink-0 ${sizeClass} ${TYPE_STYLES[type] ?? 'bg-gray-400'}`} />
  )
}
