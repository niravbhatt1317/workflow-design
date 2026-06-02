import { useState, useRef, useEffect } from 'react'
import {
  MODULES, EVENTS, FIELDS, FIELD_VALUES, OPERATORS,
  ACTION_MODULES, ACTIONS, TEAMS, NO_VALUE_OPERATORS
} from '../../data/mockData.js'

// V1 — Inline Sentence Builder
//
// The workflow IS the form. Every blank is a clickable inline dropdown —
// you fill in the sentence as you write it. No panels, no mode-switching,
// no separate forms. Just: "When ___ ___ / If ___ ___ ___ / Then ___ ___"

export default function V1LinearSentence() {
  const [steps, setSteps] = useState([])
  const [mode, setMode] = useState('edit')
  const [name, setName] = useState('Untitled Workflow')
  const [isNaming, setIsNaming] = useState(false)

  const hasTrigger = steps.some(s => s.type === 'trigger')
  const hasOtherwise = steps.some(s => s.type === 'otherwise')
  const hasAction = steps.some(s => s.type === 'action')
  const isView = mode === 'view'

  function addStep(type) {
    setSteps(s => [...s, { id: `s-${Date.now()}`, type }])
  }
  function updateStep(id, patch) {
    setSteps(s => s.map(step => step.id === id ? { ...step, ...patch } : step))
  }
  function deleteStep(id) {
    setSteps(s => s.filter(step => step.id !== id))
  }

  return (
    <div className="min-h-[calc(100vh-48px)] bg-white">
      {/* Minimal top bar */}
      <div className="sticky top-12 bg-white/90 backdrop-blur border-b border-gray-100 px-10 py-3 flex items-center justify-between z-30">
        <div className="flex items-center gap-2.5">
          {isNaming ? (
            <input
              autoFocus
              defaultValue={name}
              onBlur={e => { setName(e.target.value || 'Untitled Workflow'); setIsNaming(false) }}
              onKeyDown={e => e.key === 'Enter' && e.target.blur()}
              className="text-sm font-semibold text-gray-900 border-b border-blue-400 outline-none bg-transparent w-52"
            />
          ) : (
            <button
              onClick={() => !isView && setIsNaming(true)}
              className="text-sm font-semibold text-gray-800 hover:text-blue-600 transition-colors"
            >
              {name}
            </button>
          )}
          {steps.length > 0 && (
            <span className="text-xs text-gray-300">{steps.length} step{steps.length !== 1 ? 's' : ''}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-gray-100 rounded-md p-0.5 text-xs">
            {['edit', 'view'].map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`px-2.5 py-1 rounded transition-all ${mode === m ? 'bg-white shadow-sm text-gray-900 font-medium' : 'text-gray-500 hover:text-gray-700'}`}
              >{m}</button>
            ))}
          </div>
          {hasAction && (
            <button className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-md hover:bg-blue-700 transition-colors">
              Save workflow
            </button>
          )}
        </div>
      </div>

      {/* The document */}
      <div className="max-w-2xl mx-auto px-10 py-14">

        {/* Empty state — the first sentence */}
        {steps.length === 0 && !isView && (
          <FirstSentencePrompt onAdd={() => addStep('trigger')} />
        )}
        {steps.length === 0 && isView && (
          <p className="text-lg text-gray-300 italic">No workflow yet.</p>
        )}

        {/* All steps — each one is a sentence */}
        <div className="space-y-1">
          {steps.map(step => (
            <StepSentence
              key={step.id}
              step={step}
              isView={isView}
              allSteps={steps}
              onUpdate={patch => updateStep(step.id, patch)}
              onDelete={() => deleteStep(step.id)}
            />
          ))}
        </div>

        {/* Continue prompt */}
        {hasTrigger && !isView && (
          <ContinuePrompt hasOtherwise={hasOtherwise} onAdd={addStep} />
        )}
      </div>
    </div>
  )
}

// ─── First-sentence empty state ───────────────────────────────────────────────

function FirstSentencePrompt({ onAdd }) {
  return (
    <button
      onClick={onAdd}
      className="group flex items-baseline gap-2 text-xl mb-2 text-left"
    >
      <span className="font-bold text-blue-200 group-hover:text-blue-400 transition-colors">When</span>
      <span className="text-gray-300 group-hover:text-gray-500 border-b-2 border-dashed border-gray-200 group-hover:border-gray-400 pb-0.5 transition-all">
        choose what starts this workflow
      </span>
      <span className="text-gray-200 group-hover:text-blue-400 transition-colors text-sm">→</span>
    </button>
  )
}

// ─── Continue / add-step prompt ───────────────────────────────────────────────

function ContinuePrompt({ hasOtherwise, onAdd }) {
  const [open, setOpen] = useState(false)

  const opts = [
    { type: 'condition', kw: 'Check if',   desc: 'add a condition',        cls: 'text-amber-500 border-amber-200 hover:bg-amber-50 hover:border-amber-400' },
    { type: 'action',    kw: 'Then',      desc: 'add an action',          cls: 'text-green-600 border-green-200 hover:bg-green-50 hover:border-green-400' },
    ...(!hasOtherwise
      ? [{ type: 'otherwise', kw: 'Otherwise', desc: 'add fallback branch', cls: 'text-purple-500 border-purple-200 hover:bg-purple-50 hover:border-purple-400' }]
      : []
    ),
  ]

  return (
    <div className="mt-8 pl-4 border-l-2 border-dashed border-gray-100">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 text-sm text-gray-300 hover:text-gray-500 transition-colors group"
        >
          <span className="w-5 h-5 rounded-full border-2 border-dashed border-gray-200 group-hover:border-gray-400 flex items-center justify-center text-xs transition-colors leading-none">+</span>
          continue...
        </button>
      ) : (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-gray-400">then what?</span>
          {opts.map(o => (
            <button
              key={o.type}
              onClick={() => { onAdd(o.type); setOpen(false) }}
              className={`px-3 py-1 rounded-full border text-sm font-semibold transition-all ${o.cls}`}
            >
              {o.kw}
            </button>
          ))}
          <button
            onClick={() => setOpen(false)}
            className="text-xs text-gray-300 hover:text-gray-500 ml-1 transition-colors"
          >cancel</button>
        </div>
      )}
    </div>
  )
}

// ─── Step sentence dispatcher ─────────────────────────────────────────────────

function StepSentence({ step, isView, allSteps, onUpdate, onDelete }) {
  if (step.type === 'trigger')   return <TriggerSentence   step={step} isView={isView} onUpdate={onUpdate} onDelete={onDelete} />
  if (step.type === 'condition') return <ConditionSentence step={step} isView={isView} onUpdate={onUpdate} onDelete={onDelete} allSteps={allSteps} />
  if (step.type === 'action')    return <ActionSentence    step={step} isView={isView} onUpdate={onUpdate} onDelete={onDelete} />
  if (step.type === 'otherwise') return <OtherwiseSentence step={step} isView={isView} onDelete={onDelete} />
  return null
}

// ─── Sentence wrappers ────────────────────────────────────────────────────────

const BORDER = {
  trigger:   'border-blue-200',
  condition: 'border-amber-200',
  action:    'border-green-200',
  otherwise: 'border-purple-200',
}

function SentenceLine({ type, isView, onDelete, children }) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      className={`relative flex items-start gap-3 pl-4 py-2.5 border-l-2 ${isView ? 'border-transparent' : BORDER[type]}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-1.5 text-xl leading-relaxed">
        {children}
      </div>
      {!isView && hovered && (
        <button
          onClick={onDelete}
          className="flex-shrink-0 text-gray-200 hover:text-red-400 transition-colors text-lg leading-none pt-1.5"
        >×</button>
      )}
    </div>
  )
}

// ─── Individual sentence types ────────────────────────────────────────────────

function TriggerSentence({ step, isView, onUpdate, onDelete }) {
  const events = step.module ? (EVENTS[step.module] ?? []) : []
  const fields = step.module ? (FIELDS[step.module] ?? []) : []
  const filters = step.inlineFilters ?? []
  const [addingFilter, setAddingFilter] = useState(false)
  const [filterField, setFilterField] = useState('')

  function submitFilter() {
    if (!filterField) return
    onUpdate({ inlineFilters: [...filters, { field: filterField }] })
    setFilterField('')
    setAddingFilter(false)
  }

  return (
    <SentenceLine type="trigger" isView={isView} onDelete={onDelete}>
      <Kw color="text-blue-500">When</Kw>

      <Token
        value={step.module}
        options={MODULES}
        placeholder="[module]"
        onChange={v => onUpdate({ module: v, event: '', inlineFilters: [] })}
        color="blue"
        disabled={isView}
      />

      <Token
        value={step.event}
        options={events}
        placeholder="[event]"
        onChange={v => onUpdate({ event: v })}
        color="blue"
        disabled={!step.module || isView}
      />

      {step.event && <Word>occurs</Word>}

      {/* Inline filters */}
      {filters.map((f, i) => (
        <span key={i} className="inline-flex items-center gap-1">
          <Word>where</Word>
          <span className="inline-flex items-center gap-0.5 bg-blue-50 text-blue-600 text-base px-2.5 py-0.5 rounded-full border border-blue-100">
            {f.field}
            {!isView && (
              <button
                onClick={() => onUpdate({ inlineFilters: filters.filter((_, j) => j !== i) })}
                className="ml-1 text-blue-300 hover:text-blue-600 text-xs leading-none"
              >×</button>
            )}
          </span>
        </span>
      ))}

      {/* Add filter inline */}
      {!isView && step.module && !addingFilter && (
        <button
          onClick={() => setAddingFilter(true)}
          className="text-base text-gray-300 hover:text-blue-400 transition-colors ml-0.5 border-b border-dashed border-transparent hover:border-blue-300"
        >
          + where
        </button>
      )}
      {addingFilter && (
        <span className="inline-flex items-center gap-1.5 text-base">
          <Word>where</Word>
          <select
            value={filterField}
            onChange={e => setFilterField(e.target.value)}
            autoFocus
            className="text-base border-b-2 border-blue-400 outline-none bg-transparent text-gray-700 py-0.5"
          >
            <option value="">field…</option>
            {fields.map(f => <option key={f}>{f}</option>)}
          </select>
          <button onClick={submitFilter} className="text-sm text-blue-500 hover:text-blue-700 font-medium">add</button>
          <button onClick={() => { setAddingFilter(false); setFilterField('') }} className="text-sm text-gray-300 hover:text-gray-500">cancel</button>
        </span>
      )}
    </SentenceLine>
  )
}

function ConditionSentence({ step, isView, onUpdate, onDelete, allSteps }) {
  const trigger = allSteps.find(s => s.type === 'trigger')
  const fields = trigger?.module ? (FIELDS[trigger.module] ?? []) : Object.values(FIELDS).flat()
  const fieldValues = step.field ? (FIELD_VALUES[step.field] ?? []) : []
  const needsValue = step.operator && !NO_VALUE_OPERATORS.includes(step.operator)

  return (
    <SentenceLine type="condition" isView={isView} onDelete={onDelete}>
      <Kw color="text-amber-500">Check if</Kw>

      <Token
        value={step.field}
        options={fields}
        placeholder="[field]"
        onChange={v => onUpdate({ field: v, operator: '', value: '' })}
        color="amber"
        disabled={isView}
      />

      <Token
        value={step.operator}
        options={OPERATORS}
        placeholder="[is]"
        onChange={v => onUpdate({ operator: v, value: '' })}
        color="amber"
        disabled={!step.field || isView}
      />

      {needsValue && (
        fieldValues.length > 0
          ? <Token
              value={step.value}
              options={fieldValues}
              placeholder="[value]"
              onChange={v => onUpdate({ value: v })}
              color="amber"
              disabled={isView}
            />
          : <InlineTextInput
              value={step.value ?? ''}
              placeholder="value…"
              onChange={v => onUpdate({ value: v })}
              disabled={isView}
              color="amber"
            />
      )}
    </SentenceLine>
  )
}

function ActionSentence({ step, isView, onUpdate, onDelete }) {
  const actions = step.module ? (ACTIONS[step.module] ?? []) : []
  const sel = actions.find(a => a.label === step.action)

  return (
    <SentenceLine type="action" isView={isView} onDelete={onDelete}>
      <Kw color="text-green-600">Then</Kw>

      <Token
        value={step.module}
        options={ACTION_MODULES}
        placeholder="[category]"
        onChange={v => onUpdate({ module: v, action: '', params: {} })}
        color="green"
        disabled={isView}
      />

      <Token
        value={step.action}
        options={actions.map(a => a.label)}
        placeholder="[action]"
        onChange={v => onUpdate({ action: v, params: {} })}
        color="green"
        disabled={!step.module || isView}
      />

      {sel?.fields?.includes('team_or_user') && <>
        <Word>to</Word>
        <Token
          value={step.params?.team_or_user}
          options={TEAMS}
          placeholder="[team or user]"
          onChange={v => onUpdate({ params: { ...step.params, team_or_user: v } })}
          color="green"
          disabled={isView}
        />
      </>}

      {sel?.fields?.includes('channel') && <>
        <Word>in</Word>
        <InlineTextInput
          value={step.params?.channel ?? ''}
          placeholder="#channel"
          onChange={v => onUpdate({ params: { ...step.params, channel: v } })}
          disabled={isView}
          color="green"
        />
      </>}

      {sel?.fields?.includes('message') && <>
        <Word>saying</Word>
        <InlineTextInput
          value={step.params?.message ?? ''}
          placeholder="message…"
          onChange={v => onUpdate({ params: { ...step.params, message: v } })}
          disabled={isView}
          color="green"
          wide
        />
      </>}

      {sel?.fields?.includes('status') && <>
        <Word>to</Word>
        <Token
          value={step.params?.status}
          options={['New', 'Open', 'In Progress', 'Pending', 'Resolved', 'Closed']}
          placeholder="[status]"
          onChange={v => onUpdate({ params: { ...step.params, status: v } })}
          color="green"
          disabled={isView}
        />
      </>}

      {sel?.fields?.includes('recipient') && <>
        <Word>to</Word>
        <InlineTextInput
          value={step.params?.recipient ?? ''}
          placeholder="recipient…"
          onChange={v => onUpdate({ params: { ...step.params, recipient: v } })}
          disabled={isView}
          color="green"
        />
      </>}
    </SentenceLine>
  )
}

function OtherwiseSentence({ step, isView, onDelete }) {
  return (
    <SentenceLine type="otherwise" isView={isView} onDelete={onDelete}>
      <Kw color="text-purple-400">Otherwise</Kw>
      <span className="text-gray-200 text-base">—</span>
    </SentenceLine>
  )
}

// ─── Primitive inline elements ────────────────────────────────────────────────

/** Bold sentence keyword: When / If / Then / Otherwise */
function Kw({ color, children }) {
  return <span className={`font-bold ${color}`}>{children}</span>
}

/** Plain connector word: occurs, to, in, saying… */
function Word({ children }) {
  return <span className="text-gray-400">{children}</span>
}

// ─── Token — clickable inline dropdown ───────────────────────────────────────

const TC = {
  blue:   { filled: 'text-blue-700 border-blue-300 hover:border-blue-500',    empty: 'text-blue-300  border-blue-200  hover:text-blue-500  hover:border-blue-400' },
  amber:  { filled: 'text-amber-700 border-amber-300 hover:border-amber-500', empty: 'text-amber-300 border-amber-200 hover:text-amber-500 hover:border-amber-400' },
  green:  { filled: 'text-green-700 border-green-300 hover:border-green-500', empty: 'text-green-300 border-green-200 hover:text-green-500 hover:border-green-400' },
  purple: { filled: 'text-purple-700 border-purple-300',                      empty: 'text-purple-300 border-purple-200' },
}

function Token({ value, options, placeholder, onChange, color = 'blue', disabled = false }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const c = TC[color] ?? TC.blue

  useEffect(() => {
    if (!open) return
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  // View mode: just plain text
  if (disabled) {
    return (
      <span className={value ? 'text-gray-800' : 'text-gray-300'}>
        {value || placeholder}
      </span>
    )
  }

  return (
    <span ref={ref} className="relative inline-block">
      <button
        onClick={() => setOpen(o => !o)}
        className={`inline-flex items-center gap-0.5 border-b-2 pb-0.5 transition-all cursor-pointer ${
          value ? `${c.filled} border-solid` : `${c.empty} border-dashed`
        }`}
      >
        <span className="text-xl">{value || placeholder}</span>
        <span className="text-xs opacity-40 ml-0.5">▾</span>
      </button>

      {open && (
        <span className="absolute top-full left-0 mt-1.5 bg-white border border-gray-150 rounded-xl shadow-xl z-50 py-1.5 min-w-44 max-h-56 overflow-y-auto block"
          style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.10), 0 1.5px 4px rgba(0,0,0,0.06)' }}
        >
          {options.map(o => {
            const label = typeof o === 'string' ? o : (o.label ?? o)
            const val   = typeof o === 'string' ? o : (o.value ?? o)
            return (
              <button
                key={val}
                onClick={() => { onChange(val); setOpen(false) }}
                className={`block w-full px-4 py-2 text-sm text-left transition-colors hover:bg-gray-50 ${
                  value === val ? 'text-blue-600 font-semibold bg-blue-50/60' : 'text-gray-700'
                }`}
              >
                {label}
              </button>
            )
          })}
        </span>
      )}
    </span>
  )
}

// ─── InlineTextInput — editable inline text ───────────────────────────────────

const ITC = {
  blue:   'border-blue-400 text-blue-700',
  amber:  'border-amber-400 text-amber-700',
  green:  'border-green-400 text-green-700',
}

function InlineTextInput({ value, placeholder, onChange, disabled, color = 'green', wide = false }) {
  const [editing, setEditing] = useState(false)
  const c = ITC[color] ?? ITC.green

  if (disabled) {
    return <span className={value ? 'text-gray-800' : 'text-gray-300'}>{value || placeholder}</span>
  }

  if (editing) {
    return (
      <input
        autoFocus
        value={value}
        onChange={e => onChange(e.target.value)}
        onBlur={() => setEditing(false)}
        onKeyDown={e => e.key === 'Enter' && setEditing(false)}
        placeholder={placeholder}
        className={`border-b-2 outline-none bg-transparent text-xl pb-0.5 ${c} ${wide ? 'w-52' : 'w-32'} placeholder-gray-300`}
      />
    )
  }

  return (
    <button
      onClick={() => setEditing(true)}
      className={`border-b-2 pb-0.5 text-xl transition-all text-left ${
        value
          ? `border-solid ${c} border-opacity-40 hover:border-opacity-100`
          : 'border-dashed border-gray-200 text-gray-300 hover:text-gray-500 hover:border-gray-400'
      }`}
    >
      {value || placeholder}
    </button>
  )
}
