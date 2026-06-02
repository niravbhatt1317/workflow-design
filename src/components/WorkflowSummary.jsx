// Plain-language summary strip — helps users understand the flow at a glance

function buildSummary(steps) {
  if (!steps || steps.length === 0) return null

  const trigger = steps.find(s => s.type === 'trigger')
  const conditions = steps.filter(s => s.type === 'condition' || s.type === 'filter')
  const actions = steps.filter(s => s.type === 'action')
  const hasOtherwise = steps.some(s => s.type === 'otherwise')

  if (!trigger) return null

  const triggerText = trigger.module && trigger.event
    ? `${trigger.module} ${trigger.event}`
    : 'an event occurs'

  const filterText = trigger.inlineFilters?.length > 0
    ? ` (${trigger.inlineFilters.map(f => `${f.field}: ${f.value}`).join(', ')})`
    : ''

  const conditionText = conditions.length > 0
    ? ` → ${conditions.length} condition${conditions.length > 1 ? 's' : ''}`
    : ''

  const actionText = actions.length > 0
    ? ` → ${actions.length} action${actions.length > 1 ? 's' : ''}`
    : ''

  const branchText = hasOtherwise ? ' (with fallback)' : ''

  return `Starts when ${triggerText}${filterText}${conditionText}${actionText}${branchText}`
}

export default function WorkflowSummary({ steps, className = '' }) {
  const summary = buildSummary(steps)
  if (!summary) return null

  return (
    <div className={`flex items-center gap-2 px-4 py-2 bg-blue-50 border-b border-blue-100 ${className}`}>
      <span className="text-xs text-blue-500 font-medium flex-shrink-0">Summary</span>
      <span className="text-xs text-blue-700 truncate">{summary}</span>
    </div>
  )
}
