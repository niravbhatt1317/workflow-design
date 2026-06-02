import { useState } from 'react'
import { MODULES, EVENTS, FIELDS, FIELD_VALUES, OPERATORS, ACTION_MODULES, ACTIONS, TEAMS } from '../../data/mockData.js'

// V2: Traditional card-per-step layout — represents the "status quo" for contrast

const STEP_ICONS = { trigger: '⚡', condition: '◆', action: '▶', otherwise: '↕' }
const STEP_COLORS = {
  trigger:   { header: 'bg-blue-600',   badge: 'bg-blue-100 text-blue-700' },
  condition: { header: 'bg-amber-500',  badge: 'bg-amber-100 text-amber-700' },
  action:    { header: 'bg-green-600',  badge: 'bg-green-100 text-green-700' },
  otherwise: { header: 'bg-purple-500', badge: 'bg-purple-100 text-purple-700' },
}

export default function V2CardWizard() {
  const [steps, setSteps] = useState([])
  const [expanded, setExpanded] = useState(null)

  function addStep(type) {
    const id = `s-${Date.now()}`
    setSteps(s => [...s, { id, type }])
    setExpanded(id)
  }

  function updateStep(id, patch) {
    setSteps(s => s.map(step => step.id === id ? { ...step, ...patch } : step))
  }

  function deleteStep(id) {
    setSteps(s => s.filter(step => step.id !== id))
    if (expanded === id) setExpanded(null)
  }

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Untitled Workflow</h2>
          <p className="text-xs text-gray-400 mt-0.5">V2 — Card wizard (status quo comparison)</p>
        </div>
        {steps.length > 0 && (
          <button className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700">Save</button>
        )}
      </div>

      {/* Cards */}
      <div className="space-y-3">
        {steps.length === 0 && (
          <div className="text-center py-16 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-xl">
            No steps yet. Add a trigger to get started.
          </div>
        )}

        {steps.map((step, idx) => {
          const colors = STEP_COLORS[step.type] ?? STEP_COLORS.action
          const isOpen = expanded === step.id

          return (
            <div key={step.id} className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
              {/* Card header */}
              <div
                className={`flex items-center justify-between px-4 py-3 cursor-pointer ${colors.header} text-white`}
                onClick={() => setExpanded(isOpen ? null : step.id)}
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{STEP_ICONS[step.type]}</span>
                  <span className="text-sm font-semibold capitalize">{step.type}</span>
                  {step.module && <span className="text-white/70 text-xs">— {step.module}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-white/60 text-sm">{isOpen ? '▲' : '▼'}</span>
                  <button
                    onClick={e => { e.stopPropagation(); deleteStep(step.id) }}
                    className="text-white/60 hover:text-white text-lg leading-none"
                  >×</button>
                </div>
              </div>

              {/* Card body — always visible, forms heavy */}
              <div className="px-4 py-4 grid grid-cols-2 gap-4">
                {step.type === 'trigger' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">MODULE *</label>
                      <select
                        value={step.module ?? ''}
                        onChange={e => updateStep(step.id, { module: e.target.value, event: '' })}
                        className="w-full text-sm border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
                      >
                        <option value="">— Select —</option>
                        {MODULES.map(m => <option key={m}>{m}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">EVENT *</label>
                      <select
                        value={step.event ?? ''}
                        onChange={e => updateStep(step.id, { event: e.target.value })}
                        className="w-full text-sm border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
                        disabled={!step.module}
                      >
                        <option value="">— Select —</option>
                        {(EVENTS[step.module] ?? []).map(ev => <option key={ev}>{ev}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">FILTER FIELD</label>
                      <select
                        value={step.filterField ?? ''}
                        onChange={e => updateStep(step.id, { filterField: e.target.value })}
                        className="w-full text-sm border border-gray-300 rounded-md px-3 py-2"
                        disabled={!step.module}
                      >
                        <option value="">— Optional —</option>
                        {(FIELDS[step.module] ?? []).map(f => <option key={f}>{f}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">FILTER VALUE</label>
                      <select
                        value={step.filterValue ?? ''}
                        onChange={e => updateStep(step.id, { filterValue: e.target.value })}
                        className="w-full text-sm border border-gray-300 rounded-md px-3 py-2"
                        disabled={!step.filterField}
                      >
                        <option value="">— Optional —</option>
                        {(FIELD_VALUES[step.filterField] ?? []).map(v => <option key={v}>{v}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">CONDITION TYPE</label>
                      <select className="w-full text-sm border border-gray-300 rounded-md px-3 py-2">
                        <option>AND</option>
                        <option>OR</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">ADDITIONAL FILTER</label>
                      <input placeholder="+ Add filter condition" className="w-full text-sm border border-gray-300 rounded-md px-3 py-2" />
                    </div>
                  </>
                )}

                {step.type === 'condition' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">FIELD *</label>
                      <select
                        value={step.field ?? ''}
                        onChange={e => updateStep(step.id, { field: e.target.value })}
                        className="w-full text-sm border border-gray-300 rounded-md px-3 py-2"
                      >
                        <option value="">— Select —</option>
                        {Object.values(FIELDS).flat().map(f => <option key={f}>{f}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">OPERATOR *</label>
                      <select
                        value={step.operator ?? ''}
                        onChange={e => updateStep(step.id, { operator: e.target.value })}
                        className="w-full text-sm border border-gray-300 rounded-md px-3 py-2"
                      >
                        <option value="">— Select —</option>
                        {OPERATORS.map(op => <option key={op}>{op}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">VALUE *</label>
                      <input
                        value={step.value ?? ''}
                        onChange={e => updateStep(step.id, { value: e.target.value })}
                        placeholder="Enter value..."
                        className="w-full text-sm border border-gray-300 rounded-md px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">CONNECTOR</label>
                      <select className="w-full text-sm border border-gray-300 rounded-md px-3 py-2">
                        <option>AND</option>
                        <option>OR</option>
                      </select>
                    </div>
                  </>
                )}

                {step.type === 'action' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">CATEGORY *</label>
                      <select
                        value={step.module ?? ''}
                        onChange={e => updateStep(step.id, { module: e.target.value, action: '' })}
                        className="w-full text-sm border border-gray-300 rounded-md px-3 py-2"
                      >
                        <option value="">— Select —</option>
                        {ACTION_MODULES.map(m => <option key={m}>{m}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">ACTION *</label>
                      <select
                        value={step.action ?? ''}
                        onChange={e => updateStep(step.id, { action: e.target.value })}
                        className="w-full text-sm border border-gray-300 rounded-md px-3 py-2"
                        disabled={!step.module}
                      >
                        <option value="">— Select —</option>
                        {(ACTIONS[step.module] ?? []).map(a => <option key={a.label}>{a.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">ASSIGN TO</label>
                      <select className="w-full text-sm border border-gray-300 rounded-md px-3 py-2">
                        <option value="">— Optional —</option>
                        {TEAMS.map(t => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 mb-1">MESSAGE / BODY</label>
                      <input placeholder="Message text..." className="w-full text-sm border border-gray-300 rounded-md px-3 py-2" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-gray-500 mb-1">RUN CONDITION</label>
                      <input placeholder="Only run if... (optional)" className="w-full text-sm border border-gray-300 rounded-md px-3 py-2" />
                    </div>
                  </>
                )}

                {step.type === 'otherwise' && (
                  <div className="col-span-2 text-sm text-gray-500 py-2">
                    The Otherwise branch runs when none of the conditions above are met.
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Add step buttons */}
      <div className="mt-6 flex flex-wrap gap-2">
        {steps.length === 0 && (
          <button onClick={() => addStep('trigger')} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700">
            ⚡ Add Trigger
          </button>
        )}
        {steps.length > 0 && (
          <>
            <button onClick={() => addStep('condition')} className="flex items-center gap-2 px-3 py-2 bg-amber-500 text-white text-sm font-medium rounded-lg hover:bg-amber-600">
              ◆ Add Condition
            </button>
            <button onClick={() => addStep('action')} className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700">
              ▶ Add Action
            </button>
            {!steps.some(s => s.type === 'otherwise') && (
              <button onClick={() => addStep('otherwise')} className="flex items-center gap-2 px-3 py-2 bg-purple-500 text-white text-sm font-medium rounded-lg hover:bg-purple-600">
                ↕ Add Otherwise
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
