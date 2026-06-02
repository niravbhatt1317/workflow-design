import { MODULES, EVENTS, FIELDS, OPERATORS, FIELD_VALUES, ACTION_MODULES, ACTIONS, TEAMS, NO_VALUE_OPERATORS } from '../../data/mockData.js'

export default function ConfigPanel({ step, onUpdate, onClose, allSteps }) {
  return (
    <div className="fixed right-0 top-12 bottom-0 w-80 bg-white border-l border-gray-200 flex flex-col z-40 shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <StepTypeTag type={step.type} />
          <span className="text-sm font-medium text-gray-700 capitalize">{step.type} configuration</span>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition-colors text-lg leading-none">×</button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {step.type === 'trigger' && <TriggerConfig step={step} onUpdate={onUpdate} />}
        {step.type === 'condition' && <ConditionConfig step={step} onUpdate={onUpdate} allSteps={allSteps} />}
        {step.type === 'action' && <ActionConfig step={step} onUpdate={onUpdate} />}
        {step.type === 'otherwise' && (
          <p className="text-sm text-gray-500">The Otherwise branch runs when the condition above is <strong>not</strong> met. Add actions after it.</p>
        )}
      </div>
    </div>
  )
}

function StepTypeTag({ type }) {
  const colors = {
    trigger: 'bg-blue-100 text-blue-700',
    condition: 'bg-amber-100 text-amber-700',
    action: 'bg-green-100 text-green-700',
    otherwise: 'bg-purple-100 text-purple-700',
  }
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${colors[type] ?? 'bg-gray-100 text-gray-600'}`}>
      {type}
    </span>
  )
}

function Label({ children }) {
  return <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{children}</label>
}

function Select({ value, onChange, options, placeholder }) {
  return (
    <select
      value={value ?? ''}
      onChange={e => onChange(e.target.value)}
      className="w-full text-sm border border-gray-200 rounded-md px-3 py-2 bg-white text-gray-800 focus:outline-none focus:ring-1 focus:ring-blue-300"
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(o => (
        <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>
      ))}
    </select>
  )
}

function TriggerConfig({ step, onUpdate }) {
  const events = step.module ? (EVENTS[step.module] ?? []) : []

  return (
    <>
      <div>
        <Label>Module</Label>
        <Select
          value={step.module}
          onChange={v => onUpdate({ module: v, event: '', inlineFilters: [] })}
          options={MODULES}
          placeholder="Select module…"
        />
        <p className="text-xs text-gray-400 mt-1">This workflow runs each time this event occurs</p>
      </div>

      {step.module && (
        <div>
          <Label>Event</Label>
          <Select
            value={step.event}
            onChange={v => onUpdate({ event: v })}
            options={events}
            placeholder="Select event…"
          />
        </div>
      )}

      {step.module && step.event && (
        <div className="pt-2 border-t border-gray-100">
          <Label>Advanced filters</Label>
          <p className="text-xs text-gray-400">Use the inline + filter button in the step row to add quick filters. Advanced filters can be added here.</p>
        </div>
      )}
    </>
  )
}

function ConditionConfig({ step, onUpdate, allSteps }) {
  const trigger = allSteps.find(s => s.type === 'trigger')
  const module = trigger?.module
  const fields = module ? (FIELDS[module] ?? []) : Object.values(FIELDS).flat()
  const fieldValues = FIELD_VALUES[step.field] ?? []

  return (
    <>
      <div>
        <Label>Field</Label>
        <Select
          value={step.field}
          onChange={v => onUpdate({ field: v, value: '' })}
          options={fields}
          placeholder="Choose field…"
        />
      </div>

      {step.field && (
        <div>
          <Label>Comparison</Label>
          <Select
            value={step.operator}
            onChange={v => onUpdate({ operator: v })}
            options={OPERATORS}
            placeholder="Choose comparison…"
          />
        </div>
      )}

      {step.field && step.operator && !NO_VALUE_OPERATORS.includes(step.operator) && (
        <div>
          <Label>Value</Label>
          {fieldValues.length > 0 ? (
            <Select
              value={step.value}
              onChange={v => onUpdate({ value: v })}
              options={fieldValues}
              placeholder="Select value…"
            />
          ) : (
            <input
              value={step.value ?? ''}
              onChange={e => onUpdate({ value: e.target.value })}
              placeholder="Enter value…"
              className="w-full text-sm border border-gray-200 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-amber-300"
            />
          )}
          <p className="text-xs text-gray-400 mt-1">Actions below run only when this is true</p>
        </div>
      )}
    </>
  )
}

function ActionConfig({ step, onUpdate }) {
  const actions = step.module ? (ACTIONS[step.module] ?? []) : []
  const selectedAction = actions.find(a => a.label === step.action)

  return (
    <>
      <div>
        <Label>Action category</Label>
        <Select
          value={step.module}
          onChange={v => onUpdate({ module: v, action: '', params: {} })}
          options={ACTION_MODULES}
          placeholder="Select category…"
        />
      </div>

      {step.module && (
        <div>
          <Label>Action</Label>
          <Select
            value={step.action}
            onChange={v => onUpdate({ action: v, params: {} })}
            options={actions.map(a => a.label)}
            placeholder="Choose action…"
          />
          <p className="text-xs text-gray-400 mt-1">Define what happens when this workflow runs</p>
        </div>
      )}

      {/* Dynamic action fields */}
      {selectedAction?.fields?.includes('team_or_user') && (
        <div>
          <Label>Assign to</Label>
          <Select
            value={step.params?.team_or_user}
            onChange={v => onUpdate({ params: { ...step.params, team_or_user: v } })}
            options={TEAMS}
            placeholder="Select team or user…"
          />
          <p className="text-xs text-gray-400 mt-1">Who should handle this?</p>
        </div>
      )}

      {selectedAction?.fields?.includes('channel') && (
        <div>
          <Label>Slack channel</Label>
          <input
            value={step.params?.channel ?? ''}
            onChange={e => onUpdate({ params: { ...step.params, channel: e.target.value } })}
            placeholder="#channel-name"
            className="w-full text-sm border border-gray-200 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-green-300"
          />
        </div>
      )}

      {selectedAction?.fields?.includes('message') && (
        <div>
          <Label>Message</Label>
          <textarea
            value={step.params?.message ?? ''}
            onChange={e => onUpdate({ params: { ...step.params, message: e.target.value } })}
            placeholder="Message text… use {Field Name} for dynamic values"
            rows={3}
            className="w-full text-sm border border-gray-200 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-green-300 resize-none"
          />
          <p className="text-xs text-gray-400 mt-1">Use {'{'} FieldName {'}'} to insert dynamic values</p>
        </div>
      )}

      {selectedAction?.fields?.includes('recipient') && (
        <div>
          <Label>Recipient</Label>
          <input
            value={step.params?.recipient ?? ''}
            onChange={e => onUpdate({ params: { ...step.params, recipient: e.target.value } })}
            placeholder="Email or user…"
            className="w-full text-sm border border-gray-200 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-green-300"
          />
        </div>
      )}

      {selectedAction?.fields?.includes('status') && (
        <div>
          <Label>Status</Label>
          <Select
            value={step.params?.status}
            onChange={v => onUpdate({ params: { ...step.params, status: v } })}
            options={['New', 'Open', 'In Progress', 'Pending', 'Resolved', 'Closed']}
            placeholder="Select status…"
          />
        </div>
      )}

      {selectedAction?.fields?.includes('comment') && (
        <div>
          <Label>Comment text</Label>
          <textarea
            value={step.params?.comment ?? ''}
            onChange={e => onUpdate({ params: { ...step.params, comment: e.target.value } })}
            placeholder="Comment text…"
            rows={2}
            className="w-full text-sm border border-gray-200 rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-green-300 resize-none"
          />
        </div>
      )}

      {/* Conditions (optional) */}
      {step.action && (
        <details className="pt-2 border-t border-gray-100">
          <summary className="text-xs font-semibold text-gray-400 cursor-pointer hover:text-gray-600 uppercase tracking-wide">
            Conditions (optional)
          </summary>
          <p className="text-xs text-gray-400 mt-2">Only run this action if a specific condition is met. Coming soon.</p>
        </details>
      )}
    </>
  )
}
