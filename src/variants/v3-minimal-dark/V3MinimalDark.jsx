import { useState } from 'react'
import { EMPTY_WORKFLOW, MODULES, EVENTS, FIELDS, FIELD_VALUES, OPERATORS, ACTION_MODULES, ACTIONS, TEAMS, NO_VALUE_OPERATORS } from '../../data/mockData.js'

// V3: Dark visual treatment — same interaction model as V1, different aesthetic
// Feels like a developer/power-user tool: dark bg, monospace-adjacent, accent colors

export default function V3MinimalDark() {
  const [workflow, setWorkflow] = useState({ ...EMPTY_WORKFLOW, steps: [] })
  const [mode, setMode] = useState('edit')
  const [activeStepId, setActiveStepId] = useState(null)
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [isNaming, setIsNaming] = useState(false)

  const activeStep = workflow.steps.find(s => s.id === activeStepId) ?? null
  const hasTrigger = workflow.steps.some(s => s.type === 'trigger')

  function updateStep(id, patch) {
    setWorkflow(wf => ({ ...wf, steps: wf.steps.map(s => s.id === id ? { ...s, ...patch } : s) }))
  }

  function deleteStep(id) {
    setWorkflow(wf => ({ ...wf, steps: wf.steps.filter(s => s.id !== id) }))
    if (activeStepId === id) setActiveStepId(null)
  }

  function addStep(type) {
    const id = `s-${Date.now()}`
    setWorkflow(wf => ({ ...wf, steps: [...wf.steps, { id, type }] }))
    setActiveStepId(id)
    setShowAddMenu(false)
  }

  function renamingDone(e) {
    setWorkflow(wf => ({ ...wf, name: e.target.value || 'Untitled Workflow' }))
    setIsNaming(false)
  }

  const canAddOtherwise = hasTrigger && !workflow.steps.some(s => s.type === 'otherwise')
  const isComplete = workflow.steps.some(s => s.type === 'action')

  // Build summary
  const trigger = workflow.steps.find(s => s.type === 'trigger')
  const conditions = workflow.steps.filter(s => s.type === 'condition')
  const actions = workflow.steps.filter(s => s.type === 'action')
  const summaryParts = []
  if (trigger?.module && trigger?.event) summaryParts.push(`when ${trigger.event} in ${trigger.module}`)
  if (conditions.length > 0) summaryParts.push(`${conditions.length} condition${conditions.length > 1 ? 's' : ''}`)
  if (actions.length > 0) summaryParts.push(`${actions.length} action${actions.length > 1 ? 's' : ''}`)

  return (
    <div className="flex h-[calc(100vh-48px)] bg-gray-950 text-gray-100 font-mono">
      {/* Main area */}
      <div className={`flex flex-col flex-1 min-w-0 transition-all duration-200 ${activeStep ? 'mr-80' : ''}`}>

        {/* Header */}
        <div className="bg-gray-900 border-b border-gray-800 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isNaming ? (
              <input
                autoFocus
                defaultValue={workflow.name}
                onBlur={renamingDone}
                onKeyDown={e => e.key === 'Enter' && renamingDone(e)}
                className="text-sm font-semibold text-gray-100 border-b border-blue-400 outline-none bg-transparent font-mono"
              />
            ) : (
              <button
                onClick={() => setIsNaming(true)}
                className="text-sm font-semibold text-gray-100 hover:text-blue-400 transition-colors"
              >
                {workflow.name}
              </button>
            )}
            {workflow.steps.length > 0 && (
              <span className="text-xs text-gray-600">{workflow.steps.length} step{workflow.steps.length !== 1 ? 's' : ''}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-600 mr-1">V3 — minimal dark</span>
            {/* Mode toggle */}
            <div className="flex items-center bg-gray-800 rounded p-0.5 text-xs">
              <button
                onClick={() => setMode('edit')}
                className={`px-2.5 py-1 rounded transition-all ${mode === 'edit' ? 'bg-gray-700 text-gray-100 font-medium' : 'text-gray-500 hover:text-gray-400'}`}
              >edit</button>
              <button
                onClick={() => setMode('view')}
                className={`px-2.5 py-1 rounded transition-all ${mode === 'view' ? 'bg-gray-700 text-gray-100 font-medium' : 'text-gray-500 hover:text-gray-400'}`}
              >view</button>
            </div>
            {isComplete && (
              <button className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-500 transition-colors font-sans">
                deploy
              </button>
            )}
          </div>
        </div>

        {/* Summary bar */}
        {summaryParts.length > 0 && (
          <div className="bg-gray-900/50 border-b border-gray-800/50 px-6 py-2">
            <p className="text-xs text-gray-500">
              <span className="text-gray-600">workflow:</span>{' '}
              {summaryParts.join(' → ')}
            </p>
          </div>
        )}

        {/* Steps */}
        <div className="flex-1 overflow-y-auto px-6 py-8">
          <div className="max-w-2xl">

            {/* Empty state */}
            {workflow.steps.length === 0 && mode === 'edit' && (
              <button
                onClick={() => addStep('trigger')}
                className="w-full flex items-start gap-4 p-4 rounded border border-dashed border-gray-800 hover:border-blue-800 hover:bg-blue-950/20 transition-all group text-left"
              >
                <span className="text-blue-600 text-xs mt-0.5 font-mono">▸</span>
                <div>
                  <p className="text-sm text-gray-500 group-hover:text-blue-400 transition-colors">
                    when <span className="text-gray-700">[choose event]</span>
                  </p>
                  <p className="text-xs text-gray-700 mt-0.5">↳ choose what starts this workflow</p>
                </div>
              </button>
            )}

            {workflow.steps.map(step => (
              <div key={step.id} className="mb-0.5">
                <DarkStep
                  step={step}
                  isActive={activeStepId === step.id}
                  isViewMode={mode === 'view'}
                  onClick={() => setActiveStepId(activeStepId === step.id ? null : step.id)}
                  onDelete={() => deleteStep(step.id)}
                  onUpdate={patch => updateStep(step.id, patch)}
                />
              </div>
            ))}

            {/* Add step */}
            {hasTrigger && mode === 'edit' && (
              <div className="mt-4">
                {showAddMenu ? (
                  <DarkAddMenu
                    canAddOtherwise={canAddOtherwise}
                    onAdd={addStep}
                    onCancel={() => setShowAddMenu(false)}
                  />
                ) : (
                  <button
                    onClick={() => setShowAddMenu(true)}
                    className="flex items-center gap-2 text-xs text-gray-700 hover:text-blue-400 transition-colors group"
                  >
                    <span className="w-4 h-4 rounded border border-dashed border-gray-800 group-hover:border-blue-700 flex items-center justify-center text-xs leading-none transition-colors">+</span>
                    <span>add step</span>
                  </button>
                )}
              </div>
            )}

            {workflow.steps.length === 0 && mode === 'view' && (
              <p className="text-xs text-gray-700 italic">// no steps. switch to edit mode.</p>
            )}
          </div>
        </div>
      </div>

      {/* Config panel — dark variant */}
      {activeStep && mode === 'edit' && (
        <DarkConfigPanel
          step={activeStep}
          onUpdate={patch => updateStep(activeStep.id, patch)}
          onClose={() => setActiveStepId(null)}
          allSteps={workflow.steps}
        />
      )}
    </div>
  )
}

// ─── Step row ────────────────────────────────────────────────────────────────

const STEP_KEYWORD = { trigger: 'when', condition: 'check if', action: 'then', otherwise: 'otherwise' }
const STEP_COLOR = {
  trigger:   { kw: 'text-blue-400',   dot: 'bg-blue-500',   ring: 'ring-blue-900',   bg: 'bg-blue-950/20' },
  condition: { kw: 'text-amber-400',  dot: 'bg-amber-500',  ring: 'ring-amber-900',  bg: 'bg-amber-950/20' },
  action:    { kw: 'text-green-400',  dot: 'bg-green-500',  ring: 'ring-green-900',  bg: 'bg-green-950/20' },
  otherwise: { kw: 'text-purple-400', dot: 'bg-purple-500', ring: 'ring-purple-900', bg: 'bg-purple-950/20' },
}

function DarkStep({ step, isActive, isViewMode, onClick, onDelete, onUpdate }) {
  const colors = STEP_COLOR[step.type] ?? STEP_COLOR.action
  const keyword = STEP_KEYWORD[step.type]

  if (step.type === 'otherwise') {
    return (
      <div className="group flex items-center gap-3 py-2">
        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${colors.dot}`} />
        <span className={`text-sm font-semibold ${colors.kw}`}>otherwise</span>
        <div className="flex-1 border-t border-dashed border-purple-900" />
        {!isViewMode && (
          <button
            onClick={onDelete}
            className="opacity-0 group-hover:opacity-100 text-gray-700 hover:text-red-500 transition-all text-sm"
          >×</button>
        )}
      </div>
    )
  }

  function buildSentence() {
    if (step.type === 'trigger') {
      const parts = []
      if (step.module) parts.push(step.module)
      if (step.event) parts.push(`/ ${step.event}`)
      if (step.inlineFilters?.length > 0) {
        step.inlineFilters.forEach(f => parts.push(`[${f.field} ${f.operator} ${f.value}]`))
      }
      return parts.length > 0 ? parts.join(' ') : null
    }
    if (step.type === 'condition') {
      if (!step.field) return null
      let s = step.field
      if (step.operator) s += ` ${step.operator}`
      if (step.value) s += ` "${step.value}"`
      return s
    }
    if (step.type === 'action') {
      if (!step.action) return null
      let s = step.action
      if (step.params?.team_or_user) s += ` → ${step.params.team_or_user}`
      if (step.params?.channel) s += ` ${step.params.channel}`
      return s
    }
    return null
  }

  const sentence = buildSentence()
  const isEmpty = !sentence

  return (
    <div
      className={`group flex items-start gap-3 px-2 py-2 rounded cursor-pointer transition-all ${
        isActive ? `${colors.bg} ring-1 ${colors.ring}` : 'hover:bg-gray-900'
      }`}
      onClick={onClick}
    >
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 mt-2 ${isEmpty && !isViewMode ? 'bg-gray-700' : colors.dot}`} />
      <div className="flex-1 min-w-0">
        <p className="text-sm">
          <span className={`font-semibold ${colors.kw}`}>{keyword}</span>
          {' '}
          {sentence ? (
            <span className="text-gray-300">{sentence}</span>
          ) : (
            !isViewMode && <span className="text-gray-700 italic">[unconfigured]</span>
          )}
        </p>
        {!isViewMode && isEmpty && (
          <p className="text-xs text-gray-700 mt-0.5 ml-0">↳ click to configure</p>
        )}
      </div>
      {!isViewMode && (
        <button
          onClick={e => { e.stopPropagation(); onDelete() }}
          className="opacity-0 group-hover:opacity-100 text-gray-700 hover:text-red-500 transition-all text-sm flex-shrink-0"
        >×</button>
      )}
    </div>
  )
}

// ─── Add menu ─────────────────────────────────────────────────────────────────

function DarkAddMenu({ canAddOtherwise, onAdd, onCancel }) {
  const options = [
    { type: 'condition', label: 'check if', desc: 'condition — filter which events trigger actions', color: 'text-amber-400 hover:bg-amber-950/30' },
    { type: 'action',    label: 'then', desc: 'action — define what happens', color: 'text-green-400 hover:bg-green-950/30' },
    ...(canAddOtherwise ? [{ type: 'otherwise', label: 'otherwise', desc: 'branch — what happens when conditions are not met', color: 'text-purple-400 hover:bg-purple-950/30' }] : []),
  ]
  return (
    <div className="bg-gray-900 border border-gray-800 rounded p-1 max-w-xs">
      <p className="text-xs text-gray-600 px-2 py-1 font-mono">// decide what happens next</p>
      {options.map(o => (
        <button
          key={o.type}
          onClick={() => onAdd(o.type)}
          className={`w-full flex items-start gap-3 px-2 py-2 rounded text-left transition-colors ${o.color}`}
        >
          <span className="font-semibold text-xs mt-0.5 font-mono">{o.label}</span>
          <p className="text-xs text-gray-500">{o.desc}</p>
        </button>
      ))}
      <button
        onClick={onCancel}
        className="w-full text-xs text-gray-700 hover:text-gray-500 text-center py-1.5 transition-colors"
      >cancel</button>
    </div>
  )
}

// ─── Config panel ─────────────────────────────────────────────────────────────

function DarkConfigPanel({ step, onUpdate, onClose, allSteps }) {
  const typeColor = {
    trigger: 'text-blue-400 border-blue-900',
    condition: 'text-amber-400 border-amber-900',
    action: 'text-green-400 border-green-900',
    otherwise: 'text-purple-400 border-purple-900',
  }

  return (
    <div className="fixed right-0 top-12 bottom-0 w-80 bg-gray-900 border-l border-gray-800 flex flex-col z-40 font-mono">
      {/* Header */}
      <div className={`flex items-center justify-between px-4 py-3 border-b ${typeColor[step.type] ?? 'border-gray-800'}`}>
        <span className={`text-xs font-semibold uppercase tracking-widest ${typeColor[step.type]?.split(' ')[0] ?? 'text-gray-400'}`}>
          {STEP_KEYWORD[step.type]} / config
        </span>
        <button onClick={onClose} className="text-gray-600 hover:text-gray-400 transition-colors text-lg leading-none">×</button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 font-sans">
        {step.type === 'trigger' && <DarkTriggerConfig step={step} onUpdate={onUpdate} />}
        {step.type === 'condition' && <DarkConditionConfig step={step} onUpdate={onUpdate} allSteps={allSteps} />}
        {step.type === 'action' && <DarkActionConfig step={step} onUpdate={onUpdate} />}
        {step.type === 'otherwise' && (
          <p className="text-xs text-gray-500">The otherwise branch runs when none of the conditions above are met. Add actions after it.</p>
        )}
      </div>
    </div>
  )
}

function DarkLabel({ children }) {
  return <label className="block text-xs font-semibold text-gray-600 uppercase tracking-widest mb-1 font-mono">{children}</label>
}

function DarkSelect({ value, onChange, options, placeholder, disabled }) {
  return (
    <select
      value={value ?? ''}
      onChange={e => onChange(e.target.value)}
      disabled={disabled}
      className="w-full text-xs border border-gray-800 rounded px-3 py-2 bg-gray-950 text-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-700 disabled:opacity-40 font-mono"
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(o => (
        <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>
      ))}
    </select>
  )
}

function DarkTriggerConfig({ step, onUpdate }) {
  const events = step.module ? (EVENTS[step.module] ?? []) : []
  return (
    <>
      <div>
        <DarkLabel>module</DarkLabel>
        <DarkSelect
          value={step.module}
          onChange={v => onUpdate({ module: v, event: '', inlineFilters: [] })}
          options={MODULES}
          placeholder="-- select module --"
        />
        <p className="text-xs text-gray-700 mt-1">workflow runs each time this event occurs</p>
      </div>
      {step.module && (
        <div>
          <DarkLabel>event</DarkLabel>
          <DarkSelect
            value={step.event}
            onChange={v => onUpdate({ event: v })}
            options={events}
            placeholder="-- select event --"
          />
        </div>
      )}
    </>
  )
}

function DarkConditionConfig({ step, onUpdate, allSteps }) {
  const trigger = allSteps.find(s => s.type === 'trigger')
  const fields = trigger?.module ? (FIELDS[trigger.module] ?? []) : Object.values(FIELDS).flat()
  const fieldValues = FIELD_VALUES[step.field] ?? []

  return (
    <>
      <div>
        <DarkLabel>field</DarkLabel>
        <DarkSelect
          value={step.field}
          onChange={v => onUpdate({ field: v, value: '' })}
          options={fields}
          placeholder="-- choose field --"
        />
      </div>
      {step.field && (
        <div>
          <DarkLabel>comparison</DarkLabel>
          <DarkSelect
            value={step.operator}
            onChange={v => onUpdate({ operator: v })}
            options={OPERATORS}
            placeholder="-- choose operator --"
          />
        </div>
      )}
      {step.field && step.operator && !NO_VALUE_OPERATORS.includes(step.operator) && (
        <div>
          <DarkLabel>value</DarkLabel>
          {fieldValues.length > 0 ? (
            <DarkSelect
              value={step.value}
              onChange={v => onUpdate({ value: v })}
              options={fieldValues}
              placeholder="-- select value --"
            />
          ) : (
            <input
              value={step.value ?? ''}
              onChange={e => onUpdate({ value: e.target.value })}
              placeholder="enter value..."
              className="w-full text-xs border border-gray-800 rounded px-3 py-2 bg-gray-950 text-gray-300 focus:outline-none focus:ring-1 focus:ring-amber-900 font-mono placeholder-gray-700"
            />
          )}
          <p className="text-xs text-gray-700 mt-1">actions below run only when this is true</p>
        </div>
      )}
    </>
  )
}

function DarkActionConfig({ step, onUpdate }) {
  const actions = step.module ? (ACTIONS[step.module] ?? []) : []
  const selectedAction = actions.find(a => a.label === step.action)

  return (
    <>
      <div>
        <DarkLabel>category</DarkLabel>
        <DarkSelect
          value={step.module}
          onChange={v => onUpdate({ module: v, action: '', params: {} })}
          options={ACTION_MODULES}
          placeholder="-- select category --"
        />
      </div>
      {step.module && (
        <div>
          <DarkLabel>action</DarkLabel>
          <DarkSelect
            value={step.action}
            onChange={v => onUpdate({ action: v, params: {} })}
            options={actions.map(a => a.label)}
            placeholder="-- choose action --"
          />
        </div>
      )}

      {selectedAction?.fields?.includes('team_or_user') && (
        <div>
          <DarkLabel>assign to</DarkLabel>
          <DarkSelect
            value={step.params?.team_or_user}
            onChange={v => onUpdate({ params: { ...step.params, team_or_user: v } })}
            options={TEAMS}
            placeholder="-- select team or user --"
          />
        </div>
      )}

      {selectedAction?.fields?.includes('channel') && (
        <div>
          <DarkLabel>channel</DarkLabel>
          <input
            value={step.params?.channel ?? ''}
            onChange={e => onUpdate({ params: { ...step.params, channel: e.target.value } })}
            placeholder="#channel-name"
            className="w-full text-xs border border-gray-800 rounded px-3 py-2 bg-gray-950 text-gray-300 focus:outline-none focus:ring-1 focus:ring-green-900 font-mono placeholder-gray-700"
          />
        </div>
      )}

      {selectedAction?.fields?.includes('message') && (
        <div>
          <DarkLabel>message</DarkLabel>
          <textarea
            value={step.params?.message ?? ''}
            onChange={e => onUpdate({ params: { ...step.params, message: e.target.value } })}
            placeholder="message text... use {Field Name} for dynamic values"
            rows={3}
            className="w-full text-xs border border-gray-800 rounded px-3 py-2 bg-gray-950 text-gray-300 focus:outline-none focus:ring-1 focus:ring-green-900 font-mono placeholder-gray-700 resize-none"
          />
          <p className="text-xs text-gray-700 mt-1">use {'{FieldName}'} for dynamic values</p>
        </div>
      )}

      {selectedAction?.fields?.includes('recipient') && (
        <div>
          <DarkLabel>recipient</DarkLabel>
          <input
            value={step.params?.recipient ?? ''}
            onChange={e => onUpdate({ params: { ...step.params, recipient: e.target.value } })}
            placeholder="email or user..."
            className="w-full text-xs border border-gray-800 rounded px-3 py-2 bg-gray-950 text-gray-300 focus:outline-none focus:ring-1 focus:ring-green-900 font-mono placeholder-gray-700"
          />
        </div>
      )}

      {selectedAction?.fields?.includes('status') && (
        <div>
          <DarkLabel>status</DarkLabel>
          <DarkSelect
            value={step.params?.status}
            onChange={v => onUpdate({ params: { ...step.params, status: v } })}
            options={['New', 'Open', 'In Progress', 'Pending', 'Resolved', 'Closed']}
            placeholder="-- select status --"
          />
        </div>
      )}

      {selectedAction?.fields?.includes('comment') && (
        <div>
          <DarkLabel>comment</DarkLabel>
          <textarea
            value={step.params?.comment ?? ''}
            onChange={e => onUpdate({ params: { ...step.params, comment: e.target.value } })}
            placeholder="comment text..."
            rows={2}
            className="w-full text-xs border border-gray-800 rounded px-3 py-2 bg-gray-950 text-gray-300 focus:outline-none focus:ring-1 focus:ring-green-900 font-mono placeholder-gray-700 resize-none"
          />
        </div>
      )}
    </>
  )
}
