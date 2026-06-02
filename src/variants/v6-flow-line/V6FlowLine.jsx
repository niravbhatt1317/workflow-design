import { useState, useRef, useEffect } from 'react'
import {
  MODULES, EVENTS, FIELDS, FIELD_VALUES, OPERATORS,
  ACTION_MODULES, ACTIONS, TEAMS, NO_VALUE_OPERATORS
} from '../../data/mockData.js'

// V6 — Flow Line
//
// Based on V4's Apple-minimalist design.
// Adds a thin vertical rail that runs through all steps — like a spine.
// Each step sits on the rail with a small dot.
//
// Branching: If / condition steps and everything inside them
// are indented to the right. A short horizontal connector
// branches off the main rail to reach them.
// Otherwise snaps back to the main rail.
//
//   │
//   ● When  Incident  is created
//   │
//   │   ◦─ If  Priority  is  Critical
//   │   │
//   │   ◦─ Then  Assign to  Network Team
//   │   │
//   │   ◦─ Then  Send Slack to  #network-ops
//   │
//   ● Otherwise ────────────────────────
//   │
//   ● Then  Assign to  Standard Queue
//   │
//     + If · Then

// ─── Indent logic ─────────────────────────────────────────────────────────────

function getIndents(steps) {
  let inBranch = false
  return steps.map(step => {
    if (step.type === 'trigger')   { return 0 }
    if (step.type === 'otherwise') { inBranch = false; return 0 }
    if (step.type === 'condition') { inBranch = true;  return 1 }
    return inBranch ? 1 : 0   // actions inherit the current branch level
  })
}

// ─── Layout constants (px) ────────────────────────────────────────────────────
// Rail runs at RAIL_X from the flow container's left edge.
// Main steps: content starts at MAIN_PL.
// Indented steps: content starts at INDENT_PL.

const RAIL_X   = 17   // px — x of the rail center line
const MAIN_PL  = 40   // px — paddingLeft for main-level steps
const INDENT_PL = 68  // px — paddingLeft for indented steps (28px more than main)
const DOT_Y    = 13   // px from step top — vertical center of dots/connectors

export default function V6FlowLine() {
  const [steps, setSteps] = useState([])
  const [mode, setMode]   = useState('edit')
  const [name, setName]   = useState('Untitled Workflow')
  const [isNaming, setIsNaming] = useState(false)

  const hasTrigger   = steps.some(s => s.type === 'trigger')
  const hasOtherwise = steps.some(s => s.type === 'otherwise')
  const hasAction    = steps.some(s => s.type === 'action' && s.action)
  const isView       = mode === 'view'
  const indents      = getIndents(steps)

  function add(type) { setSteps(s => [...s, { id: `s-${Date.now()}`, type }]) }
  function upd(id, p) { setSteps(s => s.map(x => x.id === id ? { ...x, ...p } : x)) }
  function del(id)   { setSteps(s => s.filter(x => x.id !== id)) }

  return (
    <div className="min-h-[calc(100vh-48px)] bg-white">

      {/* Header */}
      <div className="sticky top-12 z-30 bg-white/95 backdrop-blur">
        <div className="max-w-xl mx-auto px-10 py-4 flex items-center justify-between">
          <div>
            {isNaming ? (
              <input
                autoFocus defaultValue={name}
                onBlur={e => { setName(e.target.value || 'Untitled Workflow'); setIsNaming(false) }}
                onKeyDown={e => e.key === 'Enter' && e.target.blur()}
                className="text-sm font-medium text-gray-900 border-b border-gray-300 outline-none bg-transparent w-52"
              />
            ) : (
              <button
                onClick={() => !isView && setIsNaming(true)}
                className="text-sm font-medium text-gray-400 hover:text-gray-700 transition-colors"
              >{name}</button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex bg-gray-100 rounded-lg p-0.5 text-xs">
              {['edit', 'view'].map(m => (
                <button
                  key={m} onClick={() => setMode(m)}
                  className={`px-3 py-1 rounded-md font-medium transition-all ${
                    mode === m ? 'bg-white shadow-sm text-gray-800' : 'text-gray-400 hover:text-gray-600'
                  }`}
                >{m[0].toUpperCase() + m.slice(1)}</button>
              ))}
            </div>
            {hasAction && (
              <button className="px-4 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-xs font-medium rounded-lg transition-colors">
                Save
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Document */}
      <div className="max-w-xl mx-auto px-10 pt-20 pb-40">

        {/* Empty state */}
        {steps.length === 0 && !isView && (
          <button onClick={() => add('trigger')} className="group text-left mb-2">
            <p className="text-2xl font-medium text-gray-200 group-hover:text-gray-400 transition-colors duration-300 leading-relaxed">
              When{' '}
              <span className="text-blue-300 underline underline-offset-4 decoration-blue-200 group-hover:text-blue-500 group-hover:decoration-blue-400 transition-all duration-300">
                something happens
              </span>
            </p>
            <p className="text-xs text-gray-300 mt-3 group-hover:text-gray-400 transition-colors">
              Click to start building your workflow
            </p>
          </button>
        )}

        {steps.length === 0 && isView && (
          <p className="text-2xl text-gray-200 font-light">No workflow yet.</p>
        )}

        {/* ── Flow line container ────────────────────────────────────── */}
        {steps.length > 0 && (
          <div className="relative">

            {/* The rail — continuous vertical line */}
            <div
              className="absolute pointer-events-none"
              style={{
                left:       RAIL_X - 0.5 + 'px',
                top:        DOT_Y + 3 + 'px',
                // Stop the rail a bit above the bottom add-line
                bottom:     isView ? '0' : '56px',
                width:      '1px',
                background: '#e8e8e8',
              }}
            />

            {/* Steps */}
            {steps.map((step, i) => (
              <FlowStep
                key={step.id}
                step={step}
                indent={indents[i]}
                isView={isView}
                allSteps={steps}
                onUpdate={p => upd(step.id, p)}
                onDelete={() => del(step.id)}
              />
            ))}

            {/* Add-line */}
            {hasTrigger && !isView && (
              <AddLine
                hasOtherwise={hasOtherwise}
                onAdd={add}
                railX={RAIL_X}
                mainPl={MAIN_PL}
              />
            )}
          </div>
        )}

        {/* Trigger-less add */}
        {steps.length === 0 && false && null}
      </div>
    </div>
  )
}

// ─── FlowStep ─────────────────────────────────────────────────────────────────

function FlowStep({ step, indent, isView, allSteps, onUpdate, onDelete }) {
  const [hovered, setHovered] = useState(false)
  const isIndented = indent > 0

  // Sizes
  const dotSize  = isIndented ? 5  : 7   // px
  const dotColor = isIndented ? '#d1d5db' : '#9ca3af'
  const dotLeft  = isIndented
    // dot sits at end of connector (RAIL_X + connector width)
    ? RAIL_X + (INDENT_PL - MAIN_PL) - 10 - dotSize / 2
    : RAIL_X - dotSize / 2

  return (
    <div
      className="relative group mb-8"
      style={{ paddingLeft: isIndented ? INDENT_PL + 'px' : MAIN_PL + 'px' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Dot */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          left:       dotLeft + 'px',
          top:        DOT_Y - dotSize / 2 + 'px',
          width:      dotSize + 'px',
          height:     dotSize + 'px',
          background: dotColor,
        }}
      />

      {/* Horizontal connector for indented steps */}
      {isIndented && (
        <div
          className="absolute pointer-events-none"
          style={{
            left:       RAIL_X + 'px',
            top:        DOT_Y + 'px',
            width:      INDENT_PL - MAIN_PL - 12 + 'px',
            height:     '1px',
            background: '#e8e8e8',
          }}
        />
      )}

      {/* Sentence */}
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-2 leading-snug">
        {step.type === 'trigger'   && <TriggerLine   step={step} isView={isView} onUpdate={onUpdate} />}
        {step.type === 'condition' && <ConditionLine step={step} isView={isView} onUpdate={onUpdate} allSteps={allSteps} />}
        {step.type === 'action'    && <ActionLine    step={step} isView={isView} onUpdate={onUpdate} />}
        {step.type === 'otherwise' && <OtherwiseLine />}
      </div>

      {/* Delete */}
      {!isView && hovered && (
        <button
          onClick={onDelete}
          className="absolute -right-5 top-0 text-gray-200 hover:text-gray-500 transition-colors text-base leading-none"
        >×</button>
      )}
    </div>
  )
}

// ─── Sentence line components ─────────────────────────────────────────────────

function TriggerLine({ step, isView, onUpdate }) {
  const events  = step.module ? (EVENTS[step.module] ?? []) : []
  const fields  = step.module ? (FIELDS[step.module]  ?? []) : []
  const filters = step.inlineFilters ?? []
  const [adding, setAdding] = useState(false)
  const [ff, setFf] = useState('')

  return (<>
    <KW>When</KW>
    <Blank value={step.module} options={MODULES} placeholder="module"
      onChange={v => onUpdate({ module: v, event: '', inlineFilters: [] })} disabled={isView} />
    <Blank value={step.event} options={events} placeholder="event"
      onChange={v => onUpdate({ event: v })} disabled={!step.module || isView} />
    {step.event && <Glue>occurs</Glue>}

    {filters.map((f, i) => (
      <span key={i} className="inline-flex items-center gap-1.5">
        <Glue>where</Glue>
        <span className="text-2xl font-semibold text-gray-900">
          {f.field}
        </span>
        {!isView && (
          <button
            onClick={() => onUpdate({ inlineFilters: filters.filter((_, j) => j !== i) })}
            className="text-gray-300 hover:text-gray-600 text-sm ml-0.5 leading-none transition-colors"
          >×</button>
        )}
      </span>
    ))}

    {!isView && step.module && !adding && (
      <button
        onClick={() => setAdding(true)}
        className="text-xl text-gray-300 hover:text-blue-400 transition-colors underline underline-offset-4 decoration-transparent hover:decoration-blue-200"
      >+ filter</button>
    )}
    {adding && (
      <span className="inline-flex items-center gap-2 text-xl">
        <Glue>where</Glue>
        <select
          autoFocus value={ff} onChange={e => setFf(e.target.value)}
          className="text-xl border-b border-gray-300 outline-none bg-transparent text-gray-700 py-0.5"
        >
          <option value="">choose field…</option>
          {fields.map(f => <option key={f}>{f}</option>)}
        </select>
        <button
          onClick={() => { if (ff) { onUpdate({ inlineFilters: [...filters, { field: ff }] }); setFf(''); setAdding(false) } }}
          className="text-xs text-blue-500 hover:text-blue-700 font-medium transition-colors"
        >Add</button>
        <button
          onClick={() => { setAdding(false); setFf('') }}
          className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
        >Cancel</button>
      </span>
    )}
  </>)
}

function ConditionLine({ step, isView, onUpdate, allSteps }) {
  const trigger  = allSteps.find(s => s.type === 'trigger')
  const flist    = trigger?.module ? (FIELDS[trigger.module] ?? []) : Object.values(FIELDS).flat()
  const fvals    = step.field ? (FIELD_VALUES[step.field] ?? []) : []
  const needsVal = step.operator && !NO_VALUE_OPERATORS.includes(step.operator)

  return (<>
    <KW>Check if</KW>
    <Blank value={step.field} options={flist} placeholder="field"
      onChange={v => onUpdate({ field: v, operator: '', value: '' })} disabled={isView} />
    <Blank value={step.operator} options={OPERATORS} placeholder="is"
      onChange={v => onUpdate({ operator: v, value: '' })} disabled={!step.field || isView} />
    {needsVal && (
      fvals.length > 0
        ? <Blank value={step.value} options={fvals} placeholder="value"
            onChange={v => onUpdate({ value: v })} disabled={isView} />
        : <TextBlank value={step.value ?? ''} placeholder="value"
            onChange={v => onUpdate({ value: v })} disabled={isView} />
    )}
  </>)
}

function ActionLine({ step, isView, onUpdate }) {
  const acts = step.module ? (ACTIONS[step.module] ?? []) : []
  const sel  = acts.find(a => a.label === step.action)

  return (<>
    <KW>Then</KW>
    <Blank value={step.module} options={ACTION_MODULES} placeholder="category"
      onChange={v => onUpdate({ module: v, action: '', params: {} })} disabled={isView} />
    <Blank value={step.action} options={acts.map(a => a.label)} placeholder="action"
      onChange={v => onUpdate({ action: v, params: {} })} disabled={!step.module || isView} />

    {sel?.fields?.includes('team_or_user') && <>
      <Glue>to</Glue>
      <Blank value={step.params?.team_or_user} options={TEAMS} placeholder="team or user"
        onChange={v => onUpdate({ params: { ...step.params, team_or_user: v } })} disabled={isView} />
    </>}
    {sel?.fields?.includes('channel') && <>
      <Glue>in</Glue>
      <TextBlank value={step.params?.channel ?? ''} placeholder="#channel"
        onChange={v => onUpdate({ params: { ...step.params, channel: v } })} disabled={isView} />
    </>}
    {sel?.fields?.includes('message') && <>
      <Glue>saying</Glue>
      <TextBlank value={step.params?.message ?? ''} placeholder="message"
        onChange={v => onUpdate({ params: { ...step.params, message: v } })} disabled={isView} wide />
    </>}
    {sel?.fields?.includes('status') && <>
      <Glue>to</Glue>
      <Blank value={step.params?.status}
        options={['New', 'Open', 'In Progress', 'Pending', 'Resolved', 'Closed']}
        placeholder="status"
        onChange={v => onUpdate({ params: { ...step.params, status: v } })} disabled={isView} />
    </>}
    {sel?.fields?.includes('recipient') && <>
      <Glue>to</Glue>
      <TextBlank value={step.params?.recipient ?? ''} placeholder="recipient"
        onChange={v => onUpdate({ params: { ...step.params, recipient: v } })} disabled={isView} />
    </>}
    {sel?.fields?.includes('subject') && <>
      <Glue>about</Glue>
      <TextBlank value={step.params?.subject ?? ''} placeholder="subject"
        onChange={v => onUpdate({ params: { ...step.params, subject: v } })} disabled={isView} />
    </>}
  </>)
}

function OtherwiseLine() {
  return (
    <span className="flex items-center gap-3 w-full">
      <span className="text-2xl font-medium text-gray-400">Otherwise</span>
      {/* Dashed rule — visually marks the "else" branch starting */}
      <span className="flex-1 border-t border-dashed border-gray-200" />
    </span>
  )
}

// ─── Add line ─────────────────────────────────────────────────────────────────

function AddLine({ hasOtherwise, onAdd, railX, mainPl }) {
  const opts = [
    { type: 'condition', label: 'Check if'   },
    { type: 'action',    label: 'Then'      },
    ...(!hasOtherwise ? [{ type: 'otherwise', label: 'Otherwise' }] : []),
  ]

  return (
    // Sit at the main indent level, dot omitted here — just the text links
    <div style={{ paddingLeft: mainPl + 'px' }} className="mt-4">
      <div className="flex items-center gap-1">
        <span className="text-sm text-gray-300 mr-1.5">Add</span>
        {opts.map((o, i) => (
          <span key={o.type} className="flex items-center gap-1">
            {i > 0 && <span className="text-gray-200 mx-0.5">·</span>}
            <button
              onClick={() => onAdd(o.type)}
              className="text-sm text-gray-400 hover:text-blue-500 transition-colors"
            >{o.label}</button>
          </span>
        ))}
      </div>
    </div>
  )
}

// ─── Primitives ───────────────────────────────────────────────────────────────

function KW({ children }) {
  return <span className="text-2xl font-medium text-gray-400">{children}</span>
}

function Glue({ children }) {
  return <span className="text-xl font-light text-gray-300">{children}</span>
}

// ─── Blank ─────────────────────────────────────────────────────────────────────

function Blank({ value, options, placeholder, onChange, disabled }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])

  function select(v) { onChange(v); setOpen(false) }

  if (disabled) {
    return (
      <span className={`text-2xl ${value ? 'font-semibold text-gray-900' : 'text-gray-200'}`}>
        {value || placeholder}
      </span>
    )
  }

  return (
    <span ref={ref} className="relative inline-block">
      <button
        onClick={() => setOpen(o => !o)}
        className={`text-2xl transition-all duration-150 ${
          value
            ? 'font-semibold text-gray-900 hover:opacity-50'
            : 'font-medium text-blue-500 underline underline-offset-4 decoration-blue-200 hover:decoration-blue-400'
        }`}
      >
        {value || placeholder}
      </button>

      {open && (
        <span
          className="absolute top-full left-0 mt-2 bg-white rounded-2xl z-50 py-1.5 min-w-52 max-h-56 overflow-y-auto block"
          style={{
            boxShadow: '0 8px 40px rgba(0,0,0,0.09), 0 2px 8px rgba(0,0,0,0.05)',
            border: '1px solid rgba(0,0,0,0.05)',
          }}
        >
          {options.map(o => {
            const v = typeof o === 'string' ? o : (o.value ?? o)
            const l = typeof o === 'string' ? o : (o.label ?? o)
            const isSel = value === v
            return (
              <button
                key={v}
                onMouseDown={e => { e.preventDefault(); select(v) }}
                className={`flex items-center justify-between w-full px-5 py-2.5 text-sm text-left transition-colors ${
                  isSel ? 'text-blue-600 font-medium bg-blue-50/60' : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span>{l}</span>
                {isSel && <span className="text-blue-400 text-xs ml-4">✓</span>}
              </button>
            )
          })}
        </span>
      )}
    </span>
  )
}

// ─── TextBlank ────────────────────────────────────────────────────────────────

function TextBlank({ value, placeholder, onChange, disabled, wide }) {
  const [editing, setEditing] = useState(false)

  if (disabled) {
    return (
      <span className={`text-2xl ${value ? 'font-semibold text-gray-900' : 'text-gray-200'}`}>
        {value || placeholder}
      </span>
    )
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
        className={`text-2xl font-semibold text-gray-900 border-b border-gray-300 outline-none bg-transparent pb-0.5 placeholder-gray-300 ${wide ? 'w-56' : 'w-36'}`}
      />
    )
  }

  return (
    <button
      onClick={() => setEditing(true)}
      className={`text-2xl text-left transition-all duration-150 ${
        value
          ? 'font-semibold text-gray-900 hover:opacity-50'
          : 'font-medium text-blue-500 underline underline-offset-4 decoration-blue-200 hover:decoration-blue-400'
      }`}
    >
      {value || placeholder}
    </button>
  )
}
