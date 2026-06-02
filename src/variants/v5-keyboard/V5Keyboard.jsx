import { useState, useRef, useEffect, useCallback } from 'react'
import {
  MODULES, EVENTS, FIELDS, FIELD_VALUES, OPERATORS,
  ACTION_MODULES, ACTIONS, TEAMS, NO_VALUE_OPERATORS
} from '../../data/mockData.js'

// V5 — Keyboard Flow
//
// You never need the mouse. Every blank is a live typeahead input.
// — Start typing: the dropdown filters instantly
// — ↑ ↓ to move through options
// — Enter or Tab to select and auto-advance to the next blank
// — Backspace on empty input clears the field and goes back
// — Tab at the end of a step opens the "continue" menu (also keyboard-driven)
// — Escape exits the current field
//
// Visual: clean warm-white, focused field has a glowing underline cursor,
// command-palette style dropdowns (dark, high-contrast, keyboard hints visible)

export default function V5Keyboard() {
  const [steps, setSteps] = useState([])
  const [name, setName] = useState('Untitled Workflow')
  const [mode, setMode] = useState('edit')
  // Which field is currently active: { stepId, field }
  const [active, setActive] = useState(null)
  // Continue-prompt state
  const [continueOpen, setContinueOpen] = useState(false)
  const [continueIdx, setContinueIdx] = useState(0)

  const continueRef = useRef(null)
  const isView = mode === 'view'
  const hasTrigger = steps.some(s => s.type === 'trigger')
  const hasOtherwise = steps.some(s => s.type === 'otherwise')

  function addStep(type) {
    const id = `s-${Date.now()}`
    setSteps(s => [...s, { id, type }])
    setContinueOpen(false)
    // Focus first field of the new step
    const firstField = FIELD_ORDER[type]?.[0]
    if (firstField) setTimeout(() => setActive({ stepId: id, field: firstField }), 30)
  }

  function upd(id, patch) {
    setSteps(s => s.map(x => x.id === id ? { ...x, ...patch } : x))
  }

  function del(id) {
    setSteps(s => s.filter(x => x.id !== id))
    if (active?.stepId === id) setActive(null)
  }

  // After a field is filled, advance to the next one (or open continue)
  const advance = useCallback((stepId, currentField) => {
    const step = steps.find(s => s.id === stepId)
    if (!step) return
    const order = getFieldOrder(step)
    const idx = order.indexOf(currentField)
    const next = order[idx + 1]
    if (next) {
      setActive({ stepId, field: next })
    } else {
      setActive(null)
      setContinueOpen(true)
      setContinueIdx(0)
      setTimeout(() => continueRef.current?.focus(), 30)
    }
  }, [steps])

  // Keyboard handler for the continue prompt
  function handleContinueKey(e) {
    const opts = getContinueOptions(hasOtherwise)
    if (e.key === 'ArrowDown') { e.preventDefault(); setContinueIdx(i => Math.min(i + 1, opts.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setContinueIdx(i => Math.max(i - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); addStep(opts[continueIdx].type) }
    else if (e.key === 'Escape') { setContinueOpen(false) }
  }

  return (
    <div className="min-h-[calc(100vh-48px)]" style={{ background: '#faf9f7' }}>
      {/* Top bar */}
      <div className="sticky top-12 bg-white/95 backdrop-blur border-b border-gray-100 z-30">
        <div className="max-w-2xl mx-auto px-10 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold text-gray-800">{name}</span>
            <span className="text-xs text-gray-300">V5 · keyboard flow</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400 hidden sm:flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 font-mono text-xs">↑↓</kbd> navigate
              <kbd className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 font-mono text-xs">↵</kbd> select
              <kbd className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 font-mono text-xs">tab</kbd> next
            </span>
            <div className="flex items-center bg-gray-100 rounded-md p-0.5 text-xs">
              {['edit', 'view'].map(m => (
                <button key={m} onClick={() => setMode(m)}
                  className={`px-2.5 py-1 rounded transition-all ${mode === m ? 'bg-white shadow-sm text-gray-900 font-medium' : 'text-gray-500'}`}
                >{m}</button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Document */}
      <div
        className="max-w-2xl mx-auto px-10 py-16"
        onClick={e => { if (e.target === e.currentTarget) setActive(null) }}
      >
        {/* Empty state — click or just start typing */}
        {steps.length === 0 && !isView && (
          <button
            autoFocus
            onClick={() => addStep('trigger')}
            onKeyDown={e => e.key === 'Enter' && addStep('trigger')}
            className="group flex items-center gap-3 text-left py-2 outline-none"
          >
            <span className="text-2xl font-bold text-blue-300 group-hover:text-blue-500 group-focus:text-blue-500 transition-colors">When</span>
            <span className="text-xl text-gray-300 group-hover:text-gray-500 group-focus:text-gray-500 border-b-2 border-dashed border-gray-200 pb-0.5 transition-all">
              press Enter to start writing your workflow
            </span>
          </button>
        )}

        {steps.length === 0 && isView && (
          <p className="text-xl text-gray-300 italic">No workflow yet.</p>
        )}

        {/* Steps */}
        <div className="space-y-1">
          {steps.map(step => (
            <V5StepRow
              key={step.id}
              step={step}
              isView={isView}
              allSteps={steps}
              active={active}
              onActivate={(field) => setActive({ stepId: step.id, field })}
              onAdvance={(field) => advance(step.id, field)}
              onUpdate={p => upd(step.id, p)}
              onDelete={() => del(step.id)}
            />
          ))}
        </div>

        {/* Continue prompt */}
        {hasTrigger && !isView && (
          <div className="mt-8 pl-4">
            {!continueOpen ? (
              <button
                onClick={() => { setContinueOpen(true); setContinueIdx(0); setTimeout(() => continueRef.current?.focus(), 30) }}
                className="flex items-center gap-2 text-sm text-gray-300 hover:text-gray-500 transition-colors group outline-none focus:text-gray-500"
              >
                <span className="w-5 h-5 rounded-full border-2 border-dashed border-gray-200 group-hover:border-gray-400 flex items-center justify-center text-xs transition-colors">+</span>
                continue...
                <kbd className="text-xs text-gray-200 font-mono ml-1">tab</kbd>
              </button>
            ) : (
              <div>
                <div
                  ref={continueRef}
                  tabIndex={0}
                  onKeyDown={handleContinueKey}
                  className="outline-none"
                >
                  <p className="text-xs text-gray-400 mb-3 font-mono">
                    what happens next? · ↑↓ navigate · ↵ select · esc cancel
                  </p>
                  <div className="bg-gray-950 rounded-2xl overflow-hidden border border-gray-800"
                    style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}
                  >
                    {getContinueOptions(hasOtherwise).map((o, i) => (
                      <button
                        key={o.type}
                        onClick={() => addStep(o.type)}
                        className={`flex items-center gap-4 w-full px-5 py-3.5 text-left transition-colors border-b border-gray-900 last:border-0 ${
                          i === continueIdx ? 'bg-gray-800' : 'hover:bg-gray-900'
                        }`}
                      >
                        <span className={`text-base font-bold w-24 ${o.color}`}>{o.kw}</span>
                        <span className="text-sm text-gray-500">{o.desc}</span>
                        {i === continueIdx && <span className="ml-auto text-xs text-gray-600 font-mono">↵</span>}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => setContinueOpen(false)}
                  className="text-xs text-gray-400 mt-2 hover:text-gray-600 transition-colors"
                >esc — cancel</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function getContinueOptions(hasOtherwise) {
  return [
    { type: 'condition', kw: 'Check if',   desc: 'add a condition — filter which events trigger actions', color: 'text-amber-400' },
    { type: 'action',    kw: 'Then',      desc: 'add an action — define what happens',                  color: 'text-green-400' },
    ...(!hasOtherwise ? [{ type: 'otherwise', kw: 'Otherwise', desc: 'add fallback branch — what happens when conditions are not met', color: 'text-purple-400' }] : []),
  ]
}

// ─── Field ordering logic ─────────────────────────────────────────────────────

const FIELD_ORDER = {
  trigger:   ['module', 'event'],
  condition: ['field', 'operator', 'value'],
  action:    ['module', 'action', 'param'],
  otherwise: [],
}

function getFieldOrder(step) {
  if (step.type === 'trigger') return ['module', 'event']
  if (step.type === 'condition') {
    const base = ['field', 'operator']
    const op = step.operator
    if (op && !NO_VALUE_OPERATORS.includes(op)) base.push('value')
    return base
  }
  if (step.type === 'action') {
    const actions = step.module ? (ACTIONS[step.module] ?? []) : []
    const sel = actions.find(a => a.label === step.action)
    const base = ['module', 'action']
    if (sel?.fields?.length > 0) {
      // Add the first meaningful param field
      const paramField = sel.fields.find(f => ['team_or_user', 'channel', 'recipient', 'status', 'message'].includes(f))
      if (paramField) base.push(paramField)
    }
    return base
  }
  return []
}

// ─── Step row ─────────────────────────────────────────────────────────────────

const STEP_BORDER = {
  trigger:   'border-blue-200',
  condition: 'border-amber-200',
  action:    'border-green-200',
  otherwise: 'border-purple-200',
}

function V5StepRow({ step, isView, allSteps, active, onActivate, onAdvance, onUpdate, onDelete }) {
  const isStepActive = active?.stepId === step.id
  const [hovered, setHovered] = useState(false)

  function fieldActive(field) { return active?.stepId === step.id && active?.field === field }
  function activateFirst() {
    const order = getFieldOrder(step)
    const firstEmpty = order.find(f => !getFieldValue(step, f))
    const target = firstEmpty || order[0]
    if (target) onActivate(target)
  }

  return (
    <div
      className={`group relative pl-5 py-3.5 border-l-2 rounded-r-xl transition-all duration-150 ${STEP_BORDER[step.type]}
        ${isView ? '' : 'hover:bg-white cursor-text'} ${isStepActive && !isView ? 'bg-white shadow-sm' : ''}`}
      onClick={e => { if (!isView && e.target === e.currentTarget) activateFirst() }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1.5">
        {step.type === 'trigger'   && <TriggerRow    step={step} isView={isView} allSteps={allSteps} fieldActive={fieldActive} onActivate={onActivate} onAdvance={onAdvance} onUpdate={onUpdate} />}
        {step.type === 'condition' && <ConditionRow  step={step} isView={isView} allSteps={allSteps} fieldActive={fieldActive} onActivate={onActivate} onAdvance={onAdvance} onUpdate={onUpdate} />}
        {step.type === 'action'    && <ActionRow     step={step} isView={isView} allSteps={allSteps} fieldActive={fieldActive} onActivate={onActivate} onAdvance={onAdvance} onUpdate={onUpdate} />}
        {step.type === 'otherwise' && <OtherwiseRow />}
      </div>
      {!isView && hovered && (
        <button onClick={onDelete}
          className="absolute top-2 right-2 text-gray-200 hover:text-red-400 transition-colors text-sm leading-none"
        >×</button>
      )}
    </div>
  )
}

function getFieldValue(step, field) {
  if (field === 'module') return step.module
  if (field === 'event') return step.event
  if (field === 'field') return step.field
  if (field === 'operator') return step.operator
  if (field === 'value') return step.value
  if (field === 'action') return step.action
  if (field === 'param') return step.params && Object.values(step.params)[0]
  if (['team_or_user', 'channel', 'message', 'recipient', 'status', 'comment'].includes(field)) {
    return step.params?.[field]
  }
  return undefined
}

// ─── Sentence rows ────────────────────────────────────────────────────────────

function TriggerRow({ step, isView, fieldActive, onActivate, onAdvance, onUpdate }) {
  const events = step.module ? (EVENTS[step.module] ?? []) : []
  return (<>
    <KW color="text-blue-500">When</KW>
    <KBToken
      value={step.module} options={MODULES} placeholder="[module]" color="blue"
      isActive={fieldActive('module')} disabled={isView}
      onActivate={() => onActivate('module')}
      onChange={v => onUpdate({ module: v, event: '', inlineFilters: [] })}
      onAdvance={() => onAdvance('module')}
      onBack={() => {}}
    />
    <KBToken
      value={step.event} options={events} placeholder="[event]" color="blue"
      isActive={fieldActive('event')} disabled={!step.module || isView}
      onActivate={() => onActivate('event')}
      onChange={v => onUpdate({ event: v })}
      onAdvance={() => onAdvance('event')}
      onBack={() => { onUpdate({ event: '' }); onActivate('module') }}
    />
    {step.event && <Prose>occurs</Prose>}
  </>)
}

function ConditionRow({ step, isView, allSteps, fieldActive, onActivate, onAdvance, onUpdate }) {
  const trigger = allSteps.find(s => s.type === 'trigger')
  const fields = trigger?.module ? (FIELDS[trigger.module] ?? []) : Object.values(FIELDS).flat()
  const fvals = step.field ? (FIELD_VALUES[step.field] ?? []) : []
  const needsVal = step.operator && !NO_VALUE_OPERATORS.includes(step.operator)

  return (<>
    <KW color="text-amber-500">Check if</KW>
    <KBToken
      value={step.field} options={fields} placeholder="[field]" color="amber"
      isActive={fieldActive('field')} disabled={isView}
      onActivate={() => onActivate('field')}
      onChange={v => onUpdate({ field: v, operator: '', value: '' })}
      onAdvance={() => onAdvance('field')}
      onBack={() => {}}
    />
    <KBToken
      value={step.operator} options={OPERATORS} placeholder="[is]" color="amber"
      isActive={fieldActive('operator')} disabled={!step.field || isView}
      onActivate={() => onActivate('operator')}
      onChange={v => onUpdate({ operator: v, value: '' })}
      onAdvance={() => onAdvance('operator')}
      onBack={() => { onUpdate({ operator: '', value: '' }); onActivate('field') }}
    />
    {needsVal && (
      fvals.length > 0
        ? <KBToken
            value={step.value} options={fvals} placeholder="[value]" color="amber"
            isActive={fieldActive('value')} disabled={isView}
            onActivate={() => onActivate('value')}
            onChange={v => onUpdate({ value: v })}
            onAdvance={() => onAdvance('value')}
            onBack={() => { onUpdate({ value: '' }); onActivate('operator') }}
          />
        : <KBTextInput
            value={step.value ?? ''} placeholder="value…" color="amber"
            isActive={fieldActive('value')} disabled={isView}
            onActivate={() => onActivate('value')}
            onChange={v => onUpdate({ value: v })}
            onAdvance={() => onAdvance('value')}
          />
    )}
  </>)
}

function ActionRow({ step, isView, fieldActive, onActivate, onAdvance, onUpdate }) {
  const actions = step.module ? (ACTIONS[step.module] ?? []) : []
  const sel = actions.find(a => a.label === step.action)
  const paramField = sel?.fields?.find(f => ['team_or_user', 'channel', 'recipient', 'status', 'message'].includes(f))

  return (<>
    <KW color="text-green-600">Then</KW>
    <KBToken
      value={step.module} options={ACTION_MODULES} placeholder="[category]" color="green"
      isActive={fieldActive('module')} disabled={isView}
      onActivate={() => onActivate('module')}
      onChange={v => onUpdate({ module: v, action: '', params: {} })}
      onAdvance={() => onAdvance('module')}
      onBack={() => {}}
    />
    <KBToken
      value={step.action} options={actions.map(a => a.label)} placeholder="[action]" color="green"
      isActive={fieldActive('action')} disabled={!step.module || isView}
      onActivate={() => onActivate('action')}
      onChange={v => onUpdate({ action: v, params: {} })}
      onAdvance={() => onAdvance('action')}
      onBack={() => { onUpdate({ action: '', params: {} }); onActivate('module') }}
    />
    {/* Dynamic param */}
    {sel && paramField && <>
      <Prose>{paramLabel(paramField)}</Prose>
      {['team_or_user', 'status'].includes(paramField) ? (
        <KBToken
          value={step.params?.[paramField]} options={paramField === 'status' ? ['New','Open','In Progress','Pending','Resolved','Closed'] : TEAMS}
          placeholder={`[${paramField.replace('_', ' ')}]`} color="green"
          isActive={fieldActive(paramField)} disabled={isView}
          onActivate={() => onActivate(paramField)}
          onChange={v => onUpdate({ params: { ...step.params, [paramField]: v } })}
          onAdvance={() => onAdvance(paramField)}
          onBack={() => { onUpdate({ params: { ...step.params, [paramField]: undefined } }); onActivate('action') }}
        />
      ) : (
        <KBTextInput
          value={step.params?.[paramField] ?? ''} placeholder={`${paramField}…`} color="green"
          isActive={fieldActive(paramField)} disabled={isView}
          onActivate={() => onActivate(paramField)}
          onChange={v => onUpdate({ params: { ...step.params, [paramField]: v } })}
          onAdvance={() => onAdvance(paramField)}
        />
      )}
    </>}
  </>)
}

function OtherwiseRow() {
  return (
    <span className="flex items-center gap-3 w-full">
      <KW color="text-purple-400">Otherwise</KW>
      <span className="flex-1 border-t border-dashed border-purple-200" />
    </span>
  )
}

function paramLabel(field) {
  return { team_or_user: 'to', channel: 'in', message: 'saying', recipient: 'to', status: 'to' }[field] ?? 'with'
}

// ─── Primitives ───────────────────────────────────────────────────────────────

function KW({ color, children }) {
  return <span className={`text-xl font-bold ${color}`}>{children}</span>
}

function Prose({ children }) {
  return <span className="text-base text-gray-300">{children}</span>
}

// ─── KBToken — typeahead token ────────────────────────────────────────────────

const KBC = {
  blue:   { active: 'text-blue-700 border-blue-500',   idle: 'text-blue-600 border-blue-300',  empty: 'text-blue-300 border-blue-200 hover:text-blue-400 hover:border-blue-300' },
  amber:  { active: 'text-amber-700 border-amber-500', idle: 'text-amber-600 border-amber-300', empty: 'text-amber-300 border-amber-200 hover:text-amber-400 hover:border-amber-300' },
  green:  { active: 'text-green-700 border-green-500', idle: 'text-green-600 border-green-300', empty: 'text-green-300 border-green-200 hover:text-green-400 hover:border-green-300' },
  purple: { active: 'text-purple-700 border-purple-500', idle: 'text-purple-600 border-purple-300', empty: 'text-purple-300 border-purple-200' },
}

function KBToken({ value, options, placeholder, onChange, onAdvance, onBack, isActive, onActivate, color = 'blue', disabled = false }) {
  const [query, setQuery] = useState('')
  const [hi, setHi] = useState(0)
  const inputRef = useRef(null)
  const c = KBC[color] ?? KBC.blue

  const filtered = query
    ? options.filter(o => (typeof o === 'string' ? o : o.label ?? o).toLowerCase().includes(query.toLowerCase()))
    : options

  useEffect(() => {
    if (isActive && !disabled) {
      inputRef.current?.focus()
      setQuery('')
      setHi(0)
    }
  }, [isActive, disabled])

  useEffect(() => { setHi(0) }, [query])

  function handleKey(e) {
    if (e.key === 'ArrowDown')  { e.preventDefault(); setHi(i => Math.min(i + 1, filtered.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(i => Math.max(i - 1, 0)) }
    else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault()
      const opt = filtered[hi]
      if (opt) { const v = typeof opt === 'string' ? opt : opt.value ?? opt; onChange(v); setQuery(''); onAdvance() }
    }
    else if (e.key === 'Backspace' && !query) { onChange(''); onBack() }
    else if (e.key === 'Escape') { inputRef.current?.blur(); setQuery('') }
  }

  function selectOpt(opt) {
    const v = typeof opt === 'string' ? opt : opt.value ?? opt
    onChange(v); setQuery(''); onAdvance()
  }

  // Disabled (view mode)
  if (disabled) {
    return <span className={`text-xl ${value ? 'text-gray-800' : 'text-gray-300'}`}>{value || placeholder}</span>
  }

  // Idle with value — clickable to re-edit
  if (!isActive && value) {
    return (
      <button onClick={onActivate}
        className={`text-xl border-b-2 border-solid border-current pb-0.5 transition-all cursor-pointer ${c.idle} hover:opacity-80`}
      >
        {value}
      </button>
    )
  }

  // Idle without value — clickable placeholder
  if (!isActive) {
    return (
      <button onClick={onActivate}
        className={`text-xl border-b-2 border-dashed pb-0.5 transition-all cursor-pointer ${c.empty}`}
      >
        {placeholder}
      </button>
    )
  }

  // Active — typeahead input
  const inputLen = Math.max((query || value || placeholder).length, 4)
  return (
    <span className="relative inline-block">
      <span className="relative inline-block">
        <input
          ref={inputRef}
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={handleKey}
          onBlur={() => setTimeout(() => { if (!query) {} }, 200)}
          placeholder={value || placeholder}
          style={{ width: `${Math.min(inputLen * 11 + 16, 260)}px` }}
          className={`text-xl outline-none bg-transparent border-b-2 pb-0.5 placeholder-current placeholder-opacity-30 ${c.active}`}
        />
        {/* Blinking cursor underline indicator */}
        <span className="absolute -bottom-0.5 left-0 right-0 h-0.5 animate-pulse opacity-60" />
      </span>

      {/* Command-palette dropdown */}
      {filtered.length > 0 && (
        <span
          className="absolute top-full left-0 mt-2 rounded-2xl z-50 min-w-52 py-1 block overflow-hidden"
          style={{
            background: '#111',
            border: '1px solid #2a2a2a',
            boxShadow: '0 24px 64px rgba(0,0,0,0.35), 0 4px 16px rgba(0,0,0,0.2)',
          }}
        >
          <span className="flex items-center justify-between px-4 py-2 border-b border-gray-900">
            <span className="text-xs text-gray-600 font-mono">
              {filtered.length} option{filtered.length !== 1 ? 's' : ''}
            </span>
            <span className="text-xs text-gray-700 font-mono flex items-center gap-2">
              <span>↑↓ move</span>
              <span>↵ select</span>
              <span>⌫ clear</span>
            </span>
          </span>
          {filtered.slice(0, 8).map((o, i) => {
            const label = typeof o === 'string' ? o : (o.label ?? o)
            return (
              <button
                key={label}
                onMouseDown={e => { e.preventDefault(); selectOpt(o) }}
                className={`flex items-center justify-between w-full px-4 py-2.5 text-sm text-left transition-colors ${
                  i === hi
                    ? 'bg-gray-800 text-white'
                    : 'text-gray-400 hover:bg-gray-900 hover:text-gray-200'
                }`}
              >
                <span>{label}</span>
                {i === hi && <span className="text-gray-600 text-xs font-mono ml-3">↵</span>}
              </button>
            )
          })}
          {filtered.length > 8 && (
            <span className="block px-4 py-2 text-xs text-gray-700 border-t border-gray-900">
              +{filtered.length - 8} more · keep typing to filter
            </span>
          )}
        </span>
      )}
    </span>
  )
}

// ─── KBTextInput — keyboard-driven free text field ────────────────────────────

function KBTextInput({ value, placeholder, onChange, onAdvance, isActive, onActivate, color = 'green', disabled = false }) {
  const inputRef = useRef(null)
  const c = KBC[color] ?? KBC.green

  useEffect(() => {
    if (isActive && !disabled) inputRef.current?.focus()
  }, [isActive, disabled])

  if (disabled) return <span className={`text-xl ${value ? 'text-gray-800' : 'text-gray-300'}`}>{value || placeholder}</span>

  if (!isActive && value) {
    return (
      <button onClick={onActivate}
        className={`text-xl border-b-2 border-solid border-current pb-0.5 ${c.idle} hover:opacity-80 transition-all`}
      >
        {value}
      </button>
    )
  }

  if (!isActive) {
    return (
      <button onClick={onActivate}
        className={`text-xl border-b-2 border-dashed pb-0.5 ${c.empty} transition-all`}
      >
        {placeholder}
      </button>
    )
  }

  return (
    <input
      ref={inputRef}
      value={value}
      onChange={e => onChange(e.target.value)}
      onKeyDown={e => {
        if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); onAdvance() }
        if (e.key === 'Escape') inputRef.current?.blur()
      }}
      placeholder={placeholder}
      className={`text-xl outline-none bg-transparent border-b-2 pb-0.5 w-40 ${c.active} placeholder-current placeholder-opacity-30`}
    />
  )
}
