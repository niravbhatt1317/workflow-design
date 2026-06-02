import { useState } from 'react'
import StepDot from '../../../components/StepDot.jsx'
import InlinePill from '../../../components/InlinePill.jsx'
import { MODULES, EVENTS, FIELDS, OPERATORS, FIELD_VALUES } from '../../../data/mockData.js'

export default function TriggerStep({ step, isActive, isViewMode, onClick, onDelete, onUpdate }) {
  const [showFilterAdd, setShowFilterAdd] = useState(false)
  const [filterDraft, setFilterDraft] = useState({ field: '', operator: 'is', value: '' })

  const module = step.module
  const event = step.event
  const filters = step.inlineFilters ?? []

  const isConfigured = module && event

  function removeFilter(i) {
    onUpdate({ inlineFilters: filters.filter((_, idx) => idx !== i) })
  }

  function commitFilter() {
    if (!filterDraft.field || !filterDraft.value) return
    onUpdate({ inlineFilters: [...filters, { ...filterDraft }] })
    setFilterDraft({ field: '', operator: 'is', value: '' })
    setShowFilterAdd(false)
  }

  const availableFields = FIELDS[module] ?? []
  const availableValues = FIELD_VALUES[filterDraft.field] ?? []

  return (
    <div
      className={`group flex items-start gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
        isActive ? 'bg-blue-50 ring-1 ring-blue-200' : 'hover:bg-gray-50'
      }`}
      onClick={onClick}
    >
      <div className="flex items-center gap-2 flex-shrink-0 mt-0.5">
        <StepDot type="trigger" />
      </div>

      <div className="flex-1 min-w-0">
        {/* Sentence line */}
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="font-semibold text-blue-700">When</span>

          {module ? (
            <span className="text-gray-700">an</span>
          ) : (
            !isViewMode && <span className="text-gray-400 italic">[choose event]</span>
          )}

          {module && (
            <span className="text-gray-800 font-medium">{module}</span>
          )}

          {event && (
            <span className="text-gray-700">{event}</span>
          )}

          {/* Inline filter pills */}
          {filters.map((f, i) => (
            <span key={i} className="flex items-center gap-1">
              {i === 0 && <span className="text-gray-500 text-xs">with</span>}
              {i > 0 && <span className="text-gray-500 text-xs">AND</span>}
              <InlinePill
                label={`${f.field}: ${f.value}`}
                variant="blue"
                onRemove={isViewMode ? undefined : () => removeFilter(i)}
              />
            </span>
          ))}

          {/* Gear for advanced config — shown on hover */}
          {isConfigured && !isViewMode && (
            <button
              onClick={e => { e.stopPropagation(); setShowFilterAdd(!showFilterAdd) }}
              className="opacity-0 group-hover:opacity-100 ml-1 text-gray-400 hover:text-blue-600 transition-all text-xs"
              title="Add filter"
            >
              + filter
            </button>
          )}
        </div>

        {/* Helper text — shown in empty/partial states, edit mode only */}
        {!isViewMode && !isConfigured && (
          <p className="text-xs text-gray-400 mt-0.5">Select an event type or schedule</p>
        )}

        {/* Inline filter add form */}
        {showFilterAdd && !isViewMode && (
          <div
            className="mt-2 flex items-center gap-2 flex-wrap"
            onClick={e => e.stopPropagation()}
          >
            <select
              value={filterDraft.field}
              onChange={e => setFilterDraft(d => ({ ...d, field: e.target.value, value: '' }))}
              className="text-xs border border-gray-200 rounded px-2 py-1 bg-white"
            >
              <option value="">Field…</option>
              {availableFields.map(f => <option key={f}>{f}</option>)}
            </select>
            <select
              value={filterDraft.operator}
              onChange={e => setFilterDraft(d => ({ ...d, operator: e.target.value }))}
              className="text-xs border border-gray-200 rounded px-2 py-1 bg-white"
            >
              {['is', 'is not', 'contains', 'is empty'].map(op => <option key={op}>{op}</option>)}
            </select>
            {availableValues.length > 0 ? (
              <select
                value={filterDraft.value}
                onChange={e => setFilterDraft(d => ({ ...d, value: e.target.value }))}
                className="text-xs border border-gray-200 rounded px-2 py-1 bg-white"
              >
                <option value="">Value…</option>
                {availableValues.map(v => <option key={v}>{v}</option>)}
              </select>
            ) : (
              <input
                value={filterDraft.value}
                onChange={e => setFilterDraft(d => ({ ...d, value: e.target.value }))}
                placeholder="Value…"
                className="text-xs border border-gray-200 rounded px-2 py-1 w-24"
              />
            )}
            <button onClick={commitFilter} className="text-xs text-blue-600 font-medium hover:underline">Add</button>
            <button onClick={() => setShowFilterAdd(false)} className="text-xs text-gray-400 hover:underline">Cancel</button>
          </div>
        )}
      </div>

      {/* Delete */}
      {!isViewMode && (
        <button
          onClick={e => { e.stopPropagation(); onDelete() }}
          className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-all flex-shrink-0 text-sm"
        >×</button>
      )}
    </div>
  )
}
