import { useState, useRef, useEffect, Fragment } from 'react'
import {
  MODULES, EVENTS, FIELDS, FIELD_VALUES, OPERATORS,
  ACTION_MODULES, ACTIONS, TEAMS, ROLES,
  SCHEDULE_FREQUENCIES, FIELD_CHANGED_FIELDS,
  NO_VALUE_OPERATORS, MULTI_VALUE_OPERATORS, THRESHOLD_OPERATORS, THRESHOLD_UNITS,
} from '../../data/mockData.js'

// V8 — Keyboard Flow

// ─── Node info — shown in bottom bar and tooltips ─────────────────────────────

const NODE_INFO = {
  trigger: {
    label: 'When', color: 'text-blue-500',
    when:   'Starting point — fires once per matching event or on a schedule',
    how:    'Pick a module + event. Add "or when" for multiple triggers in one node',
    output: 'Starts the workflow. All steps below run for each matching event',
  },
  filter: {
    label: 'Only when', color: 'text-cyan-600',
    when:   'Hard gate — if this fails the entire workflow stops. Put it early',
    how:    'Pick field → operator → value. Stack filters for AND logic',
    output: 'Continues if true · Stops the entire workflow if false — nothing below runs',
  },
  condition: {
    label: 'Check if', color: 'text-amber-500',
    when:   'Your workflow needs to take different paths based on a field value',
    how:    'Pick field → operator → value. Use + condition for AND / OR logic',
    output: 'True → runs indented branch · False → skips to main flow below (implicit default)',
  },
  'otherwise-if': {
    label: 'Otherwise, check if', color: 'text-violet-500',
    when:   'Chain another condition — "if not Finance, check if HR…"',
    how:    'Same fields as Check if. Sits at the same indent level as the Check if above',
    output: 'Runs only when all previous conditions were false AND this one is true',
  },
  otherwise: {
    label: 'Otherwise', color: 'text-violet-500',
    when:   'Explicit fallback for when no preceding condition matched',
    how:    'No fields to fill — structural only. Add Then actions below it',
    output: 'Runs only when all preceding Check if / Otherwise check if were false',
  },
  action: {
    label: 'Then', color: 'text-emerald-600',
    when:   'Anything that actually does something — assign, notify, update, create',
    how:    'Pick a category (Assign / Notify / Update…) then the specific action',
    output: 'Executes the action and moves to the next step',
  },
  or_when: {
    label: '+ or when', color: 'text-blue-400',
    when:   'This workflow should start on multiple different events',
    how:    'Each "or when" row is independent — any one match fires the workflow',
    output: 'Workflow starts when any of the listed events occur (OR logic between rows)',
  },
  add_cond: {
    label: '+ and/or condition', color: 'text-amber-500',
    when:   'You need compound logic — "Priority is High AND Status is Open"',
    how:    'Each row joins with AND or OR (click the badge between rows to toggle)',
    output: 'Branch runs when all AND conditions match, or when any OR condition matches',
  },
}

// ─── Step metadata ────────────────────────────────────────────────────────────

const META = {
  trigger: {
    text: 'text-blue-500', dotHex: '#3b82f6', iconBg: '#eff6ff',
    hoverBg: 'hover:bg-blue-50/40',
  },
  condition: {
    text: 'text-amber-500', dotHex: '#f59e0b', iconBg: '#fffbeb',
    hoverBg: 'hover:bg-amber-50/40',
  },
  action: {
    text: 'text-emerald-600', dotHex: '#059669', iconBg: '#ecfdf5',
    hoverBg: 'hover:bg-emerald-50/40',
  },
  otherwise: {
    text: 'text-violet-500', dotHex: '#8b5cf6', iconBg: '#f5f3ff',
    hoverBg: 'hover:bg-violet-50/30',
  },
  'otherwise-if': {
    text: 'text-violet-500', dotHex: '#8b5cf6', iconBg: '#f5f3ff',
    hoverBg: 'hover:bg-violet-50/30',
  },
  filter: {
    text: 'text-cyan-600', dotHex: '#0891b2', iconBg: '#ecfeff',
    hoverBg: 'hover:bg-cyan-50/40',
  },
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function Icon({ type, size = 'sm' }) {
  const lg = size === 'rail'
  if (type === 'trigger') return (
    <svg width={lg?14:11} height={lg?17:13} viewBox="0 0 10 13" fill="currentColor" aria-hidden>
      <path d="M6 0.5L1.5 7h3L3 12.5 9.5 6h-3.5L6 0.5z"/>
    </svg>
  )
  if (type === 'condition') return (
    <svg width={lg?14:11} height={lg?14:11} viewBox="0 0 10 10" fill="currentColor" aria-hidden>
      <path d="M5 0L10 5L5 10L0 5Z"/>
    </svg>
  )
  if (type === 'action') return (
    <svg width={lg?16:13} height={lg?12:10} viewBox="0 0 13 10" fill="none"
      stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M1 5h10M8 2l3 3-3 3"/>
    </svg>
  )
  if (type === 'otherwise' || type === 'otherwise-if') return (
    <svg width={lg?15:12} height={lg?15:12} viewBox="0 0 12 12" fill="none"
      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 1v4A2.5 2.5 0 005.5 7.5H9"/><path d="M7 6l2 1.5L7 9"/>
    </svg>
  )
  if (type === 'filter') return (
    <svg width={lg?13:10} height={lg?14:11} viewBox="0 0 10 12" fill="currentColor" aria-hidden>
      <path d="M0.5 1.5h9L6.5 6v5l-3-1.5V6L0.5 1.5z"/>
    </svg>
  )
  return null
}

// ─── Layout constants ─────────────────────────────────────────────────────────

const RAIL_X     = 18
const BRANCH_X   = 66
const ICON_BOX   = 24
const LEVEL_STEP = BRANCH_X - RAIL_X

// ─── Indent logic ─────────────────────────────────────────────────────────────

function getIndents(steps) {
  let depth = 0
  return steps.map(step => {
    if (step.type === 'trigger')      { depth = 0; return 0 }
    if (step.type === 'filter')       { return depth }
    if (step.type === 'otherwise')    { if (depth > 0) depth--; return depth }
    if (step.type === 'otherwise-if') { if (depth > 0) depth--; depth++; return depth }
    if (step.type === 'condition')    { depth++; return depth }
    return depth
  })
}

// ─── Step-type colors for WhatNextBar ────────────────────────────────────────

const WHAT_NEXT_CLS = {
  trigger:        'bg-blue-50 text-blue-500',
  filter:         'bg-cyan-50 text-cyan-600',
  condition:      'bg-amber-50 text-amber-500',
  action:         'bg-emerald-50 text-emerald-600',
  otherwise:      'bg-violet-50 text-violet-500',
  'otherwise-if': 'bg-violet-50 text-violet-500',
}

// ─── First-field helper ───────────────────────────────────────────────────────
// Returns the field id to focus when a step is first activated.

function getFirstField(step) {
  if (step.type === 'trigger') {
    const ts = step.triggers?.length > 0 ? step.triggers : [{ module: step.module, event: step.event }]
    for (let i = 0; i < ts.length; i++) {
      if (!ts[i].module) return `trigger_module_${i}`
      if (ts[i].module === 'Schedule') {
        if (!ts[i].frequency) return `trigger_freq_${i}`
        continue
      }
      if (!ts[i].event)  return `trigger_event_${i}`
      const needsField = ts[i].event === 'field changed' || ts[i].event === 'status changed to'
      if (needsField && !ts[i].changedField) return `trigger_changedfield_${i}`
    }
    return `trigger_module_0`
  }
  if (step.type === 'filter') {
    if (!step.field)    return 'filter_field'
    if (!step.operator) return 'filter_op'
    return 'filter_field'
  }
  if (step.type === 'condition' || step.type === 'otherwise-if') {
    const cs = step.conditions?.length > 0 ? step.conditions : [{ field: step.field, operator: step.operator }]
    for (let i = 0; i < cs.length; i++) {
      if (!cs[i].field)    return `cond_field_${i}`
      if (!cs[i].operator) return `cond_op_${i}`
      const needsVal = cs[i].operator && !NO_VALUE_OPERATORS.includes(cs[i].operator)
      if (needsVal && !cs[i].value) return `cond_val_${i}`
    }
    return `cond_field_0`
  }
  if (step.type === 'action') {
    if (!step.module) return 'action_module'
    if (!step.action) return 'action_action'
    const hideModule = step.action.toLowerCase().startsWith(step.module.toLowerCase())
    return hideModule ? 'action_action' : 'action_module'
  }
  return null
}

// ─── Root component ───────────────────────────────────────────────────────────

export default function V8FlowIcon() {
  const [steps, setSteps]           = useState([])
  const [mode, setMode]             = useState('edit')
  const [name, setName]             = useState('Untitled Workflow')
  const [isNaming, setIsNaming]     = useState(false)
  const [active, setActive]         = useState(null)   // { stepId, field }
  const [undoBuffer, setUndoBuffer] = useState(null)   // { step, index } for undo
  const undoTimer                   = useRef(null)

  const hasTrigger   = steps.some(s => s.type === 'trigger')
  const hasOtherwise = steps.some(s => s.type === 'otherwise')
  const hasAction    = steps.some(s => s.type === 'action' && s.action)
  const isView       = mode === 'view'
  const indents      = getIndents(steps)


  function add(type) {
    const id = `s-${Date.now()}`
    setSteps(s => [...s, { id, type }])
    if (!isView) {
      const field = getFirstField({ id, type })
      if (field) setTimeout(() => setActive({ stepId: id, field }), 30)
    }
  }
  function ins(beforeId, type) {
    setSteps(s => {
      const ns = { id: `s-${Date.now()}`, type }
      if (!beforeId) return [...s, ns]
      const idx = s.findIndex(x => x.id === beforeId)
      return idx === -1 ? [...s, ns] : [...s.slice(0, idx), ns, ...s.slice(idx)]
    })
  }
  function upd(id, p) { setSteps(s => s.map(x => x.id === id ? { ...x, ...p } : x)) }
  function del(id) {
    setSteps(s => {
      const idx = s.findIndex(x => x.id === id)
      if (idx === -1) return s
      setUndoBuffer({ step: s[idx], index: idx })
      clearTimeout(undoTimer.current)
      undoTimer.current = setTimeout(() => setUndoBuffer(null), 5000)
      return s.filter(x => x.id !== id)
    })
    if (active?.stepId === id) setActive(null)
  }
  function undoDelete() {
    if (!undoBuffer) return
    clearTimeout(undoTimer.current)
    setSteps(s => {
      const next = [...s]
      next.splice(undoBuffer.index, 0, undoBuffer.step)
      return next
    })
    setUndoBuffer(null)
  }
  function dup(id) {
    setSteps(s => {
      const idx = s.findIndex(x => x.id === id)
      if (idx === -1) return s
      const clone = { ...s[idx], id: `s-${Date.now()}` }
      return [...s.slice(0, idx + 1), clone, ...s.slice(idx + 1)]
    })
  }

  // Any key on the empty canvas starts the trigger and opens the module dropdown
  useEffect(() => {
    if (steps.length > 0 || isView) return
    function handleKey(e) {
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const id = `s-${Date.now()}`
        setSteps([{ id, type: 'trigger' }])
        setTimeout(() => setActive({ stepId: id, field: 'trigger_module_0' }), 30)
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [steps.length, isView])

  return (
    <div className="min-h-[calc(100vh-48px)] bg-white"
      onClick={e => { if (e.target === e.currentTarget) setActive(null) }}
    >
      {/* Header */}
      <div className="sticky top-12 z-30 bg-white/95 backdrop-blur">
        <div className="max-w-xl mx-auto px-10 py-4 flex items-center justify-between">
          <div>
            {isNaming ? (
              <input autoFocus defaultValue={name}
                onBlur={e => { setName(e.target.value || 'Untitled Workflow'); setIsNaming(false) }}
                onKeyDown={e => e.key === 'Enter' && e.target.blur()}
                className="text-sm font-medium text-gray-900 border-b border-gray-300 outline-none bg-transparent w-52"
              />
            ) : (
              <button onClick={() => !isView && setIsNaming(true)}
                className="text-sm font-medium text-gray-400 hover:text-gray-700 transition-colors"
              >{name}</button>
            )}
          </div>
          <div className="flex items-center gap-4">
            {/* Keyboard hint strip */}
            {!isView && (
              <span className="hidden sm:flex items-center gap-2 text-[11px] text-gray-300 font-mono">
                <span className="flex items-center gap-1">
                  <kbd className="px-1 py-0.5 rounded bg-gray-100 text-gray-400">↑↓</kbd> move
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1 py-0.5 rounded bg-gray-100 text-gray-400">↵</kbd> select
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1 py-0.5 rounded bg-gray-100 text-gray-400">⌫</kbd> clear
                </span>
              </span>
            )}
            <div className="flex bg-gray-100 rounded-lg p-0.5 text-xs">
              {['edit', 'view'].map(m => (
                <button key={m} onClick={() => setMode(m)}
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

      {/* Undo toast */}
      {undoBuffer && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3
          bg-gray-900 text-white text-xs px-4 py-2.5 rounded-xl shadow-lg">
          <span className="text-gray-300">Step deleted</span>
          <button onClick={undoDelete}
            className="font-semibold text-white underline underline-offset-2 hover:no-underline">
            Undo
          </button>
        </div>
      )}

      {/* Document */}
      <div className="max-w-xl mx-auto px-10 pt-20 pb-40"
        onClick={e => { if (e.target === e.currentTarget) setActive(null) }}
      >
        {/* Empty state */}
        {steps.length === 0 && !isView && (
          <button onClick={() => add('trigger')} className="group text-left mb-2">
            <span className="flex items-center gap-2 text-blue-300 group-hover:text-blue-500 transition-colors duration-200 mb-1">
              <Icon type="trigger" />
              <span className="text-2xl font-medium">When</span>
            </span>
            <p className="text-xl text-gray-200 group-hover:text-gray-400 transition-colors pl-5 underline underline-offset-4 decoration-gray-200 group-hover:decoration-blue-300">
              something happens
            </p>
            <p className="text-xs text-gray-300 mt-3 group-hover:text-gray-400 transition-colors">
              Click to start — then type to fill each field
            </p>
          </button>
        )}
        {steps.length === 0 && isView && (
          <p className="text-2xl text-gray-200 font-light">No workflow yet.</p>
        )}

        {/* Flow container */}
        {steps.length > 0 && (
          <div className="relative">
            {/* Main vertical rail — edit mode only; view mode uses per-step segments in FlowStep */}
            {!isView && (
              <div className="absolute pointer-events-none" style={{
                left: RAIL_X - 0.75 + 'px', top: '28px', bottom: '0',
                width: '1.5px', background: '#d1d5db',
              }} />
            )}

            {(() => {
              const maxD = indents.length > 0 ? Math.max(0, ...indents) : 0
              const lastRailIdxByLevel = {}
              for (let L = 0; L <= maxD; L++) {
                lastRailIdxByLevel[L] = steps.reduce((last, s, j) => {
                  const d = indents[j]
                  if (d === L || (d === L + 1 && (s.type === 'condition' || s.type === 'otherwise-if'))) return j
                  return last
                }, -1)
              }

            return steps.map((step, i) => {
              const indent        = indents[i]
              const nextIndent    = indents[i + 1] ?? 0
              const nextStep      = steps[i + 1]
              const nextStepType  = nextStep?.type ?? null
              const closing = []
              for (let l = nextIndent + 1; l <= indent; l++) closing.push(l)
              if (nextStepType === 'otherwise-if' && indent > 0 && !closing.includes(indent)) {
                closing.push(indent)
              }
              const nextId = nextStep?.id ?? null

              return (
                <Fragment key={step.id}>
                  <FlowStep
                    step={step}
                    stepIndex={i}
                    indent={indent}
                    nextIndent={nextIndent}
                    nextStepType={nextStepType}
                    isLast={i === steps.length - 1}
                    lastRailIdxByLevel={lastRailIdxByLevel}
                    isView={isView}
                    allSteps={steps}
                    onUpdate={p => upd(step.id, p)}
                    onDelete={() => del(step.id)}
                    onDuplicate={() => dup(step.id)}
                    activeField={active?.stepId === step.id ? active.field : null}
                    onActivate={field => setActive({ stepId: step.id, field })}
                    onContinue={
                      step.type === 'trigger' || step.type === 'condition' || step.type === 'otherwise-if'
                        ? () => setActive(prev =>
                            prev?.stepId === step.id && prev?.field === 'what_next'
                              ? null
                              : { stepId: step.id, field: 'what_next' }
                          )
                        : () => setActive(null)
                    }
                    onAddStep={
                      step.type === 'trigger' || step.type === 'condition' || step.type === 'otherwise-if'
                        ? add : undefined
                    }
                  />
                  {!isView && closing.map(l => (
                    <div key={l} style={{ height: 0, position: 'relative', zIndex: 5 }}>
                      <div style={{
                        position: 'absolute',
                        left: (RAIL_X + l * LEVEL_STEP - 10) + 'px',
                        top: '-24px',
                      }}>
                        <AddDot
                          options={[
                            { type: 'otherwise-if', label: 'Otherwise, check if' },
                            { type: 'condition',    label: 'Check if'             },
                            { type: 'action',       label: 'Then'                 },
                          ]}
                          onSelect={type => ins(nextId, type)}
                        />
                      </div>
                    </div>
                  ))}
                </Fragment>
              )
            })})()}

            {hasTrigger && !isView && (
              <div className="mt-2" style={{ marginLeft: RAIL_X - 10 + 'px' }}>
                <AddDot
                  options={[
                    { type: 'condition', label: 'Check if'  },
                    { type: 'action',    label: 'Then'      },
                    ...(!hasOtherwise ? [{ type: 'otherwise', label: 'Otherwise' }] : []),
                  ]}
                  onSelect={add}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── FlowStep ─────────────────────────────────────────────────────────────────

function FlowStep({ step, stepIndex, indent, nextIndent, nextStepType, isLast, lastRailIdxByLevel, isView, allSteps,
                    onUpdate, onDelete, onDuplicate, activeField, onActivate, onContinue, onAddStep }) {
  const [hovered, setHovered]               = useState(false)
  const [cardTypeOverride, setCardOverride] = useState(null)

  // Reset override when leaving what_next (so card snaps back to the step's own type)
  useEffect(() => {
    if (activeField !== 'what_next') setCardOverride(null)
  }, [activeField])

  const cardType = (activeField && !isView) ? (cardTypeOverride ?? step.type) : null
  const meta          = META[step.type] ?? META.action
  const isIndented    = indent > 0
  const isBranchEntry = isIndented && (step.type === 'condition' || step.type === 'otherwise-if')

  const thisRailX = RAIL_X + indent * LEVEL_STEP
  const prevRailX = RAIL_X + (indent - 1) * LEVEL_STEP
  const spacerL   = thisRailX - ICON_BOX / 2
  const spacerR   = 28 - ICON_BOX / 2
  const ICON_Y    = 24

  const branchRails = Array.from({ length: indent }, (_, i) => {
    const level    = i + 1
    const railX    = RAIL_X + level * LEVEL_STEP
    const isEntry  = indent === level && (step.type === 'condition' || step.type === 'otherwise-if')
    const continues = nextIndent >= level && !(nextStepType === 'otherwise-if' && level === indent)
    const top = isEntry ? ICON_Y + 'px' : '0'

    let bottom, height
    if (!isView) {
      bottom = continues ? '-28px' : '-14px'
    } else {
      const lastForLevel = lastRailIdxByLevel?.[level] ?? -1
      if (stepIndex > lastForLevel) return null
      if (stepIndex === lastForLevel) {
        if (isEntry) return null
        height = ICON_Y + 'px'
      } else {
        bottom = '-28px'
      }
    }
    return { level, railX, top, bottom, height }
  }).filter(Boolean)

  function activateFirst() {
    if (isView || activeField) return
    const f = getFirstField(step)
    if (f) onActivate(f)
  }

  return (
    <div
      className={`relative group mb-7 rounded-xl transition-colors duration-150 ${!isView ? meta.hoverBg : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={e => { if (e.target === e.currentTarget) activateFirst() }}
    >
      {branchRails.map(({ level, railX, top, bottom, height }) => (
        <div key={level} className="absolute pointer-events-none" style={{
          left: railX - 0.75 + 'px', top, bottom, height,
          width: '1.5px', background: '#d1d5db', zIndex: 0,
        }} />
      ))}

      {/* View-mode main rail: ends at the last step the main rail directly connects to */}
      {isView && (() => {
        const lastForMain = lastRailIdxByLevel?.[0] ?? -1
        if (step.type === 'trigger' && stepIndex >= lastForMain) return null
        if (stepIndex > lastForMain) return null
        const isTrigger = step.type === 'trigger'
        const top    = isTrigger ? ICON_Y + 'px' : '0'
        const isLastForMain = stepIndex === lastForMain
        const bottom = isLastForMain ? undefined : '-28px'
        const height = isLastForMain ? ICON_Y + 'px' : undefined
        return (
          <div className="absolute pointer-events-none" style={{
            left: RAIL_X - 0.75 + 'px', top, bottom, height,
            width: '1.5px', background: '#d1d5db', zIndex: 0,
          }} />
        )
      })()}

      {isBranchEntry && (
        <div className="absolute pointer-events-none" style={{
          left:                   prevRailX - 0.75 + 'px',
          top:                    0,
          width:                  LEVEL_STEP - ICON_BOX / 2 + 1 + 'px',
          height:                 ICON_Y + 'px',
          borderLeft:             '1.5px solid #d1d5db',
          borderBottom:           '1.5px solid #d1d5db',
          borderBottomLeftRadius: '10px',
          zIndex:                 1,
        }} />
      )}

      <div className="relative flex items-start py-2" style={{ zIndex: 2 }}>
        <div className="flex-shrink-0" style={{ width: spacerL }} />
        <IconBadge type={step.type} meta={meta} />
        <div className="flex-shrink-0" style={{ width: spacerR }} />

        <div className="flex flex-wrap items-center gap-x-2 gap-y-2 leading-none flex-1 min-w-0">
          {step.type === 'trigger'   && <TriggerLine   step={step} isView={isView} onUpdate={onUpdate}
            activeField={activeField} onActivate={onActivate} onContinue={onContinue}
            onAddStep={onAddStep} hasOtherwise={allSteps.some(s => s.type === 'otherwise')}
            onWhatNextType={setCardOverride} />}
          {step.type === 'filter'    && <FilterLine    step={step} isView={isView} onUpdate={onUpdate} allSteps={allSteps}
            activeField={activeField} onActivate={onActivate} onContinue={onContinue} />}
          {step.type === 'condition' && <ConditionLine step={step} isView={isView} onUpdate={onUpdate} allSteps={allSteps}
            activeField={activeField} onActivate={onActivate} onContinue={onContinue}
            onAddStep={onAddStep} hasOtherwise={allSteps.some(s => s.type === 'otherwise')}
            onWhatNextType={setCardOverride} />}
          {step.type === 'otherwise-if' && <OtherwiseIfLine step={step} isView={isView} onUpdate={onUpdate} allSteps={allSteps}
            activeField={activeField} onActivate={onActivate} onContinue={onContinue}
            onAddStep={onAddStep} hasOtherwise={allSteps.some(s => s.type === 'otherwise')}
            onWhatNextType={setCardOverride} />}
          {step.type === 'action'    && <ActionLine    step={step} isView={isView} onUpdate={onUpdate}
            activeField={activeField} onActivate={onActivate} onContinue={onContinue} />}
          {step.type === 'otherwise' && <OtherwiseLine />}
        </div>

        {!isView && hovered && (
          <span className="flex-shrink-0 flex items-center gap-1.5 ml-3">
            <TipBtn tip="Duplicate this node" onClick={onDuplicate}
              className="text-gray-300 hover:text-gray-600 transition-colors leading-none">
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <rect x="4.5" y="4.5" width="8" height="8" rx="1.5"/>
                <path d="M2.5 9.5V2.5a1 1 0 011-1h7"/>
              </svg>
            </TipBtn>
            <TipBtn tip="Remove this node" onClick={onDelete}
              className="text-gray-300 hover:text-red-400 transition-colors leading-none">
              <svg width="12" height="13" viewBox="0 0 12 13" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M1 3h10M4 3V2a1 1 0 011-1h2a1 1 0 011 1v1M3 3l.667 7.5A1 1 0 004.66 11.5h2.68a1 1 0 00.993-.9L9 3"/>
              </svg>
            </TipBtn>
          </span>
        )}
      </div>

      {/* Info card — floats to the right of this step while it is active */}
      {cardType && (
        <div className="absolute left-full top-0 ml-4 z-50 pointer-events-none">
          <NodeInfoCard type={cardType} />
        </div>
      )}
    </div>
  )
}

// ─── TipBtn — button with an instant tooltip ─────────────────────────────────

function TipBtn({ tip, onClick, className, children }) {
  const [show, setShow] = useState(false)
  return (
    <span className="relative inline-flex flex-shrink-0"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      <button onClick={onClick} className={className}>{children}</button>
      {show && (
        <span className="absolute bottom-full left-1/2 mb-1.5 px-1.5 py-0.5
          text-[10px] font-medium text-white bg-gray-700 rounded whitespace-nowrap pointer-events-none z-50"
          style={{ transform: 'translateX(-50%)' }}>
          {tip}
        </span>
      )}
    </span>
  )
}

// ─── Shared primitives ────────────────────────────────────────────────────────

function IconBadge({ type, meta }) {
  return (
    <span className={`flex-shrink-0 flex items-center justify-center ${meta.text}`}
      style={{
        width: ICON_BOX, height: ICON_BOX, marginTop: 4,
        borderRadius: 6, background: meta.iconBg,
        position: 'relative', zIndex: 2, flexShrink: 0,
      }}
    >
      <Icon type={type} size="rail" />
    </span>
  )
}

function KW({ type, children }) {
  const meta = META[type] ?? META.action
  return <span className={`text-2xl font-medium leading-none ${meta.text}`}>{children}</span>
}

function Glue({ children }) {
  return <span className="text-xl font-light text-gray-300 leading-none">{children}</span>
}

function paramLabel(field) {
  return { team_or_user: 'to', channel: 'in', message: 'saying', recipient: 'to', status: 'to', comment: 'with' }[field] ?? 'with'
}

// ─── Sentence line components ─────────────────────────────────────────────────

function TriggerLine({ step, isView, onUpdate, activeField, onActivate, onContinue,
                       onAddStep, hasOtherwise, onWhatNextType }) {
  const triggers = step.triggers?.length > 0
    ? step.triggers
    : [{ module: step.module ?? '', event: step.event ?? '' }]

  function updT(i, patch) {
    onUpdate({ triggers: triggers.map((t, j) => j === i ? { ...t, ...patch } : t) })
  }

  function addTrigger() {
    const next = [...triggers, { module: '', event: '' }]
    onUpdate({ triggers: next })
    onActivate(`trigger_module_${next.length - 1}`)
  }

  return (
    <div className="flex flex-col gap-2 flex-1">
      {triggers.map((t, i) => {
        const isSchedule     = t.module === 'Schedule'
        const events         = t.module && !isSchedule ? (EVENTS[t.module] ?? []) : []
        const needsFieldPick = t.event === 'field changed' || t.event === 'status changed to'
        const fieldPickOpts  = t.event === 'field changed'
          ? (FIELD_CHANGED_FIELDS[t.module] ?? [])
          : t.event === 'status changed to'
            ? (FIELD_VALUES['Status'] ?? [])
            : []

        return (
          <div key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {i === 0
              ? <KW type="trigger">When</KW>
              : <span className="text-base font-medium text-blue-300 select-none" style={{ minWidth: 28 }}>or</span>
            }

            {/* Module picker */}
            <KBBlank
              value={t.module} options={MODULES} placeholder="module" color="blue"
              isActive={activeField === `trigger_module_${i}`} disabled={isView}
              onActivate={() => onActivate(`trigger_module_${i}`)}
              onChange={v => updT(i, { module: v, event: '', changedField: '' })}
              onNext={() => onActivate(isSchedule ? `trigger_freq_${i}` : `trigger_event_${i}`)}
              onPrev={i > 0 ? () => onActivate(`trigger_event_${i - 1}`) : undefined}
            />

            {/* Schedule: frequency picker */}
            {isSchedule && (
              <KBBlank
                value={t.frequency} options={SCHEDULE_FREQUENCIES} placeholder="frequency" color="blue"
                isActive={activeField === `trigger_freq_${i}`} disabled={isView}
                onActivate={() => onActivate(`trigger_freq_${i}`)}
                onChange={v => updT(i, { frequency: v })}
                onNext={() => { if (triggers[i + 1]) onActivate(`trigger_module_${i + 1}`); else onContinue() }}
                onBack={() => { updT(i, { frequency: '' }); onActivate(`trigger_module_${i}`) }}
                onPrev={() => onActivate(`trigger_module_${i}`)}
              />
            )}

            {/* Record event: event picker */}
            {!isSchedule && (
              <KBBlank
                value={t.event} options={events} placeholder="event" color="blue"
                isActive={activeField === `trigger_event_${i}`} disabled={!t.module || isView}
                onActivate={() => onActivate(`trigger_event_${i}`)}
                onChange={v => updT(i, { event: v, changedField: '' })}
                onNext={newEvt => {
                  const needsField = newEvt === 'field changed' || newEvt === 'status changed to'
                  if (needsField) onActivate(`trigger_changedfield_${i}`)
                  else if (triggers[i + 1]) onActivate(`trigger_module_${i + 1}`)
                  else onContinue()
                }}
                onBack={() => { updT(i, { event: '' }); onActivate(`trigger_module_${i}`) }}
                onPrev={() => onActivate(`trigger_module_${i}`)}
              />
            )}

            {/* Extra picker for 'field changed' or 'status changed to' */}
            {!isSchedule && needsFieldPick && (
              <>
                {t.event === 'field changed' && <Glue>on</Glue>}
                <KBBlank
                  value={t.changedField} options={fieldPickOpts}
                  placeholder={t.event === 'field changed' ? 'which field' : 'which status'}
                  color="blue"
                  isActive={activeField === `trigger_changedfield_${i}`} disabled={isView}
                  onActivate={() => onActivate(`trigger_changedfield_${i}`)}
                  onChange={v => updT(i, { changedField: v })}
                  onNext={() => { if (triggers[i + 1]) onActivate(`trigger_module_${i + 1}`); else onContinue() }}
                  onBack={() => { updT(i, { changedField: '' }); onActivate(`trigger_event_${i}`) }}
                  onPrev={() => onActivate(`trigger_event_${i}`)}
                />
              </>
            )}

            {!isView && triggers.length > 1 && (
              <button
                onClick={() => onUpdate({ triggers: triggers.filter((_, j) => j !== i) })}
                className="text-gray-300 hover:text-gray-500 text-sm leading-none transition-colors"
              >×</button>
            )}
          </div>
        )
      })}

      {/* What-next bar — shown immediately after trigger is completed */}
      {!isView && activeField === 'what_next' && (
        <WhatNextBar
          onAddTrigger={addTrigger}
          onAddStep={onAddStep}
          onDismiss={onContinue}
          hasOtherwise={hasOtherwise}
          onHiType={onWhatNextType}
        />
      )}

      {/* Persistent "+ or when" link when not in what_next mode */}
      {!isView && activeField !== 'what_next' && (
        <button
          onClick={addTrigger}
          className="text-xs text-gray-300 hover:text-blue-400 transition-colors text-left mt-0.5"
        >+ or when</button>
      )}
    </div>
  )
}

function FilterLine({ step, isView, onUpdate, allSteps, activeField, onActivate, onContinue }) {
  const trigger  = allSteps.find(s => s.type === 'trigger')
  const mod      = trigger?.triggers?.[0]?.module ?? trigger?.module
  const flist    = mod ? (FIELDS[mod] ?? []) : Object.values(FIELDS).flat()
  const fvals    = step.field ? (FIELD_VALUES[step.field] ?? []) : []
  const needsVal = step.operator && !NO_VALUE_OPERATORS.includes(step.operator)
  const isMulti  = MULTI_VALUE_OPERATORS.includes(step.operator)
  const isThresh = THRESHOLD_OPERATORS.includes(step.operator)

  return (<>
    <KW type="filter">Only when</KW>
    <KBBlank value={step.field} options={flist} placeholder="field" color="cyan"
      isActive={activeField === 'filter_field'} disabled={isView}
      onActivate={() => onActivate('filter_field')}
      onChange={v => onUpdate({ field: v, operator: '', value: '' })}
      onNext={() => onActivate('filter_op')}
    />
    <KBBlank value={step.operator} options={OPERATORS} placeholder="is" color="cyan"
      isActive={activeField === 'filter_op'} disabled={!step.field || isView}
      onActivate={() => onActivate('filter_op')}
      onChange={v => onUpdate({ operator: v, value: '' })}
      onNext={newOp => {
        if (newOp && !NO_VALUE_OPERATORS.includes(newOp)) onActivate('filter_val')
        else onContinue()
      }}
      onBack={() => { onUpdate({ operator: '', value: '' }); onActivate('filter_field') }}
      onPrev={() => onActivate('filter_field')}
    />
    {needsVal && isMulti && (
      <KBTagInput value={step.value ?? ''} placeholder="keyword, keyword…" color="cyan"
        isActive={activeField === 'filter_val'} disabled={isView}
        onActivate={() => onActivate('filter_val')}
        onChange={v => onUpdate({ value: v })}
        onNext={() => onContinue()}
        onPrev={() => onActivate('filter_op')}
      />
    )}
    {needsVal && isThresh && (
      <KBThresholdInput value={step.value ?? ''} color="cyan"
        isActive={activeField === 'filter_val'} disabled={isView}
        onActivate={() => onActivate('filter_val')}
        onChange={v => onUpdate({ value: v })}
        onNext={() => onContinue()}
        onPrev={() => onActivate('filter_op')}
      />
    )}
    {needsVal && !isMulti && !isThresh && (
      fvals.length > 0
        ? <KBBlank value={step.value} options={fvals} placeholder="value" color="cyan"
            isActive={activeField === 'filter_val'} disabled={isView}
            onActivate={() => onActivate('filter_val')}
            onChange={v => onUpdate({ value: v })}
            onNext={() => onContinue()}
            onBack={() => { onUpdate({ value: '' }); onActivate('filter_op') }}
            onPrev={() => onActivate('filter_op')}
          />
        : <KBTextBlank value={step.value ?? ''} placeholder="value" color="cyan"
            isActive={activeField === 'filter_val'} disabled={isView}
            onActivate={() => onActivate('filter_val')}
            onChange={v => onUpdate({ value: v })}
            onNext={() => onContinue()}
            onPrev={() => onActivate('filter_op')}
          />
    )}
  </>)
}

function ConditionLine({ step, isView, onUpdate, allSteps, activeField, onActivate, onContinue,
                         onAddStep, hasOtherwise, onWhatNextType }) {
  const conditions = step.conditions?.length > 0
    ? step.conditions
    : [{ field: step.field ?? '', operator: step.operator ?? '', value: step.value ?? '' }]
  const logic = step.logic ?? 'and'

  const trigger = allSteps.find(s => s.type === 'trigger')
  const mod     = trigger?.triggers?.[0]?.module ?? trigger?.module
  const flist   = mod ? (FIELDS[mod] ?? []) : Object.values(FIELDS).flat()

  function updC(i, patch) {
    onUpdate({ conditions: conditions.map((c, j) => j === i ? { ...c, ...patch } : c) })
  }
  function addCondition() {
    const next = [...conditions, { field: '', operator: '', value: '' }]
    onUpdate({ conditions: next })
    onActivate(`cond_field_${next.length - 1}`)
  }
  function advanceFromVal(i) {
    if (conditions[i + 1]) onActivate(`cond_field_${i + 1}`)
    else onContinue()
  }

  return (
    <div className="flex flex-col gap-2 flex-1">
      {conditions.map((c, i) => {
        const fvals    = c.field ? (FIELD_VALUES[c.field] ?? []) : []
        const needsVal = c.operator && !NO_VALUE_OPERATORS.includes(c.operator)
        const isMulti  = MULTI_VALUE_OPERATORS.includes(c.operator)
        const isThresh = THRESHOLD_OPERATORS.includes(c.operator)
        return (
          <div key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {i === 0 ? (
              <KW type="condition">Check if</KW>
            ) : (
              <button
                onClick={() => !isView && onUpdate({ logic: logic === 'and' ? 'or' : 'and' })}
                title="Click to switch AND / OR"
                className={`text-xs font-semibold px-2 py-0.5 rounded-md transition-colors select-none ${
                  isView ? 'cursor-default' : 'cursor-pointer'
                } ${logic === 'and'
                  ? 'bg-amber-50 text-amber-400 hover:bg-amber-100'
                  : 'bg-violet-50 text-violet-400 hover:bg-violet-100'
                }`}
              >{logic}</button>
            )}
            <KBBlank value={c.field} options={flist} placeholder="field" color="amber"
              isActive={activeField === `cond_field_${i}`} disabled={isView}
              onActivate={() => onActivate(`cond_field_${i}`)}
              onChange={v => updC(i, { field: v, operator: '', value: '' })}
              onNext={() => onActivate(`cond_op_${i}`)}
              onBack={i === 0 ? undefined : () => onUpdate({ conditions: conditions.filter((_, j) => j !== i) })}
              onPrev={i === 0 ? undefined : () => {
                const prev = conditions[i - 1]
                const prevNeedsVal = prev.operator && !NO_VALUE_OPERATORS.includes(prev.operator)
                if (prevNeedsVal && prev.value) onActivate(`cond_val_${i - 1}`)
                else onActivate(`cond_op_${i - 1}`)
              }}
            />
            <KBBlank value={c.operator} options={OPERATORS} placeholder="is" color="amber"
              isActive={activeField === `cond_op_${i}`} disabled={!c.field || isView}
              onActivate={() => onActivate(`cond_op_${i}`)}
              onChange={v => updC(i, { operator: v, value: '' })}
              onNext={newOp => {
                if (newOp && !NO_VALUE_OPERATORS.includes(newOp)) onActivate(`cond_val_${i}`)
                else advanceFromVal(i)
              }}
              onBack={() => { updC(i, { operator: '', value: '' }); onActivate(`cond_field_${i}`) }}
              onPrev={() => onActivate(`cond_field_${i}`)}
            />
            {needsVal && isMulti && (
              <KBTagInput value={c.value ?? ''} placeholder="keyword, keyword…" color="amber"
                isActive={activeField === `cond_val_${i}`} disabled={isView}
                onActivate={() => onActivate(`cond_val_${i}`)}
                onChange={v => updC(i, { value: v })}
                onNext={() => advanceFromVal(i)}
                onPrev={() => onActivate(`cond_op_${i}`)}
              />
            )}
            {needsVal && isThresh && (
              <KBThresholdInput value={c.value ?? ''} color="amber"
                isActive={activeField === `cond_val_${i}`} disabled={isView}
                onActivate={() => onActivate(`cond_val_${i}`)}
                onChange={v => updC(i, { value: v })}
                onNext={() => advanceFromVal(i)}
                onPrev={() => onActivate(`cond_op_${i}`)}
              />
            )}
            {needsVal && !isMulti && !isThresh && (
              fvals.length > 0
                ? <KBBlank value={c.value} options={fvals} placeholder="value" color="amber"
                    isActive={activeField === `cond_val_${i}`} disabled={isView}
                    onActivate={() => onActivate(`cond_val_${i}`)}
                    onChange={v => updC(i, { value: v })}
                    onNext={() => advanceFromVal(i)}
                    onBack={() => { updC(i, { value: '' }); onActivate(`cond_op_${i}`) }}
                    onPrev={() => onActivate(`cond_op_${i}`)}
                  />
                : <KBTextBlank value={c.value ?? ''} placeholder="value" color="amber"
                    isActive={activeField === `cond_val_${i}`} disabled={isView}
                    onActivate={() => onActivate(`cond_val_${i}`)}
                    onChange={v => updC(i, { value: v })}
                    onNext={() => advanceFromVal(i)}
                    onPrev={() => onActivate(`cond_op_${i}`)}
                  />
            )}
            {!isView && conditions.length > 1 && (
              <button
                onClick={() => onUpdate({ conditions: conditions.filter((_, j) => j !== i) })}
                className="text-gray-300 hover:text-gray-500 text-sm leading-none transition-colors"
              >×</button>
            )}
          </div>
        )
      })}

      {/* What-next bar — shown after condition is fully filled */}
      {!isView && activeField === 'what_next' && (
        <WhatNextBar
          addConditionLabel="+ and/or"
          onAddTrigger={addCondition}
          onAddStep={onAddStep}
          onDismiss={onContinue}
          hasOtherwise={hasOtherwise}
          conditionMode
          onHiType={onWhatNextType}
        />
      )}

      {/* Persistent "+ condition" link when not in what_next mode */}
      {!isView && activeField !== 'what_next' && (
        <button
          onClick={addCondition}
          className="text-xs text-gray-300 hover:text-amber-500 transition-colors text-left mt-0.5"
        >+ condition</button>
      )}

      {/* "if false" annotation — communicates the implicit default path */}
      {!isView && (
        <p className="text-[10px] text-gray-300 mt-2 leading-tight">
          ↓ skips this branch if false — main flow continues below
        </p>
      )}
    </div>
  )
}

// Param fields in priority order — first one found on the action drives the inline display
const INLINE_PARAM_FIELDS = ['team_or_user', 'recipient', 'channel', 'status', 'priority',
                              'category', 'change_type', 'summary', 'asset_type', 'message',
                              'field_name', 'duration']

function ActionLine({ step, isView, onUpdate, activeField, onActivate, onContinue }) {
  const acts       = step.module ? (ACTIONS[step.module] ?? []) : []
  const sel        = acts.find(a => a.label === step.action)
  const paramField = sel?.fields?.find(f => INLINE_PARAM_FIELDS.includes(f))
  const hideModule = !!(step.action && step.module && step.action.toLowerCase().startsWith(step.module.toLowerCase()))

  // Options per param type
  function paramOptions(f) {
    if (f === 'team_or_user')  return [...TEAMS, ...ROLES]
    if (f === 'recipient')     return [...ROLES, ...TEAMS]
    if (f === 'status')        return FIELD_VALUES['Status'] ?? []
    if (f === 'priority')      return FIELD_VALUES['Priority'] ?? []
    if (f === 'category')      return FIELD_VALUES['Category'] ?? []
    if (f === 'change_type')   return FIELD_VALUES['Change Type'] ?? []
    if (f === 'asset_type')    return FIELD_VALUES['Asset Type'] ?? []
    if (f === 'duration')      return ['15 minutes', '30 minutes', '1 hour', '2 hours', '4 hours', '8 hours', '1 day']
    return []
  }
  function paramPlaceholder(f) {
    const map = {
      team_or_user: 'team or user', recipient: 'recipient', channel: 'channel',
      status: 'status', priority: 'priority', category: 'category',
      change_type: 'change type', summary: 'summary', asset_type: 'asset type',
      field_name: 'field', message: 'message', duration: 'duration',
    }
    return map[f] ?? f
  }

  return (<>
    <KW type="action">Then</KW>
    {!hideModule && <KBBlank value={step.module} options={ACTION_MODULES} placeholder="category" color="emerald"
      isActive={activeField === 'action_module'} disabled={isView}
      onActivate={() => onActivate('action_module')}
      onChange={v => onUpdate({ module: v, action: '', params: {} })}
      onNext={() => onActivate('action_action')}
    />}
    <KBBlank value={step.action} options={acts.map(a => a.label)} placeholder="action" color="emerald"
      isActive={activeField === 'action_action'} disabled={!step.module || isView}
      onActivate={() => onActivate('action_action')}
      onChange={v => onUpdate({ action: v, params: {} })}
      onNext={newAction => {
        const newSel = acts.find(a => a.label === newAction)
        const pf = newSel?.fields?.find(f => INLINE_PARAM_FIELDS.includes(f))
        if (pf) onActivate(`action_param_${pf}`)
        else onContinue()
      }}
      onBack={() => { onUpdate({ action: '', params: {} }); onActivate('action_module') }}
      onPrev={() => onActivate('action_module')}
    />
    {sel && paramField && (() => {
      const opts = paramOptions(paramField)
      const ph   = paramPlaceholder(paramField)
      const isText = ['summary', 'message', 'field_name', 'field_value'].includes(paramField)
      return <>
        <Glue>{paramLabel(paramField)}</Glue>
        {isText ? (
          <KBTextBlank
            value={step.params?.[paramField] ?? ''} placeholder={ph} color="emerald"
            isActive={activeField === `action_param_${paramField}`} disabled={isView}
            onActivate={() => onActivate(`action_param_${paramField}`)}
            onChange={v => onUpdate({ params: { ...step.params, [paramField]: v } })}
            onNext={() => onContinue()}
            onPrev={() => onActivate('action_action')}
          />
        ) : (
          <KBBlank
            value={step.params?.[paramField]} options={opts} placeholder={ph} color="emerald"
            isActive={activeField === `action_param_${paramField}`} disabled={isView}
            onActivate={() => onActivate(`action_param_${paramField}`)}
            onChange={v => onUpdate({ params: { ...step.params, [paramField]: v } })}
            onNext={() => onContinue()}
            onBack={() => { onUpdate({ params: { ...step.params, [paramField]: undefined } }); onActivate('action_action') }}
            onPrev={() => onActivate('action_action')}
          />
        )}
      </>
    })()}
  </>)
}

function OtherwiseLine() {
  return (
    <span className="flex items-center gap-3 w-full">
      <KW type="otherwise">Otherwise</KW>
      <span className="flex-1 border-t border-dashed border-violet-200 mt-px" />
    </span>
  )
}

// ─── OtherwiseIfLine ──────────────────────────────────────────────────────────
// "Otherwise if [condition]" — chained else-if node.
// Visually: "Otherwise" in violet + "if" in amber + condition fields in amber.
// Structurally identical to ConditionLine but with the compound keyword.

function OtherwiseIfLine({ step, isView, onUpdate, allSteps, activeField, onActivate, onContinue,
                           onAddStep, hasOtherwise, onWhatNextType }) {
  const conditions = step.conditions?.length > 0
    ? step.conditions
    : [{ field: step.field ?? '', operator: step.operator ?? '', value: step.value ?? '' }]
  const logic = step.logic ?? 'and'

  const trigger = allSteps.find(s => s.type === 'trigger')
  const mod     = trigger?.triggers?.[0]?.module ?? trigger?.module
  const flist   = mod ? (FIELDS[mod] ?? []) : Object.values(FIELDS).flat()

  function updC(i, patch) {
    onUpdate({ conditions: conditions.map((c, j) => j === i ? { ...c, ...patch } : c) })
  }
  function addCondition() {
    const next = [...conditions, { field: '', operator: '', value: '' }]
    onUpdate({ conditions: next })
    onActivate(`cond_field_${next.length - 1}`)
  }
  function advanceFromVal(i) {
    if (conditions[i + 1]) onActivate(`cond_field_${i + 1}`)
    else onContinue()
  }

  return (
    <div className="flex flex-col gap-2 flex-1">
      {conditions.map((c, i) => {
        const fvals    = c.field ? (FIELD_VALUES[c.field] ?? []) : []
        const needsVal = c.operator && !NO_VALUE_OPERATORS.includes(c.operator)
        const isMulti  = MULTI_VALUE_OPERATORS.includes(c.operator)
        const isThresh = THRESHOLD_OPERATORS.includes(c.operator)
        return (
          <div key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {i === 0 ? (
              // Compound keyword: "Otherwise," (violet) + "check if" (amber)
              <span className="flex items-center gap-1.5">
                <KW type="otherwise">Otherwise,</KW>
                <KW type="condition">check if</KW>
              </span>
            ) : (
              <button
                onClick={() => !isView && onUpdate({ logic: logic === 'and' ? 'or' : 'and' })}
                title="Click to switch AND / OR"
                className={`text-xs font-semibold px-2 py-0.5 rounded-md transition-colors select-none ${
                  isView ? 'cursor-default' : 'cursor-pointer'
                } ${logic === 'and'
                  ? 'bg-amber-50 text-amber-400 hover:bg-amber-100'
                  : 'bg-violet-50 text-violet-400 hover:bg-violet-100'
                }`}
              >{logic}</button>
            )}
            <KBBlank value={c.field} options={flist} placeholder="field" color="amber"
              isActive={activeField === `cond_field_${i}`} disabled={isView}
              onActivate={() => onActivate(`cond_field_${i}`)}
              onChange={v => updC(i, { field: v, operator: '', value: '' })}
              onNext={() => onActivate(`cond_op_${i}`)}
              onPrev={i === 0 ? undefined : () => {
                const prev = conditions[i - 1]
                const prevNeedsVal = prev.operator && !NO_VALUE_OPERATORS.includes(prev.operator)
                if (prevNeedsVal && prev.value) onActivate(`cond_val_${i - 1}`)
                else onActivate(`cond_op_${i - 1}`)
              }}
            />
            <KBBlank value={c.operator} options={OPERATORS} placeholder="is" color="amber"
              isActive={activeField === `cond_op_${i}`} disabled={!c.field || isView}
              onActivate={() => onActivate(`cond_op_${i}`)}
              onChange={v => updC(i, { operator: v, value: '' })}
              onNext={newOp => {
                if (newOp && !NO_VALUE_OPERATORS.includes(newOp)) onActivate(`cond_val_${i}`)
                else advanceFromVal(i)
              }}
              onBack={() => { updC(i, { operator: '', value: '' }); onActivate(`cond_field_${i}`) }}
              onPrev={() => onActivate(`cond_field_${i}`)}
            />
            {needsVal && isMulti && (
              <KBTagInput value={c.value ?? ''} placeholder="keyword, keyword…" color="amber"
                isActive={activeField === `cond_val_${i}`} disabled={isView}
                onActivate={() => onActivate(`cond_val_${i}`)}
                onChange={v => updC(i, { value: v })}
                onNext={() => advanceFromVal(i)}
                onPrev={() => onActivate(`cond_op_${i}`)}
              />
            )}
            {needsVal && isThresh && (
              <KBThresholdInput value={c.value ?? ''} color="amber"
                isActive={activeField === `cond_val_${i}`} disabled={isView}
                onActivate={() => onActivate(`cond_val_${i}`)}
                onChange={v => updC(i, { value: v })}
                onNext={() => advanceFromVal(i)}
                onPrev={() => onActivate(`cond_op_${i}`)}
              />
            )}
            {needsVal && !isMulti && !isThresh && (
              fvals.length > 0
                ? <KBBlank value={c.value} options={fvals} placeholder="value" color="amber"
                    isActive={activeField === `cond_val_${i}`} disabled={isView}
                    onActivate={() => onActivate(`cond_val_${i}`)}
                    onChange={v => updC(i, { value: v })}
                    onNext={() => advanceFromVal(i)}
                    onBack={() => { updC(i, { value: '' }); onActivate(`cond_op_${i}`) }}
                    onPrev={() => onActivate(`cond_op_${i}`)}
                  />
                : <KBTextBlank value={c.value ?? ''} placeholder="value" color="amber"
                    isActive={activeField === `cond_val_${i}`} disabled={isView}
                    onActivate={() => onActivate(`cond_val_${i}`)}
                    onChange={v => updC(i, { value: v })}
                    onNext={() => advanceFromVal(i)}
                    onPrev={() => onActivate(`cond_op_${i}`)}
                  />
            )}
            {!isView && conditions.length > 1 && (
              <button
                onClick={() => onUpdate({ conditions: conditions.filter((_, j) => j !== i) })}
                className="text-gray-300 hover:text-gray-500 text-sm leading-none transition-colors"
              >×</button>
            )}
          </div>
        )
      })}

      {!isView && activeField === 'what_next' && (
        <WhatNextBar
          addConditionLabel="+ and/or"
          onAddTrigger={addCondition}
          onAddStep={onAddStep}
          onDismiss={onContinue}
          hasOtherwise={hasOtherwise}
          conditionMode
          onHiType={onWhatNextType}
        />
      )}

      {!isView && activeField !== 'what_next' && (
        <button
          onClick={addCondition}
          className="text-xs text-gray-300 hover:text-amber-500 transition-colors text-left mt-0.5"
        >+ condition</button>
      )}
    </div>
  )
}

// ─── WhatNextBar — inline keyboard-navigable "what next?" prompt ──────────────
//
// Shown after a trigger step is fully completed. User can:
//  • Add another trigger to this node (or when)
//  • Add a downstream node (If / Only when / Then / Otherwise)
// Keyboard: ← → navigate chips · ↵ select · Esc dismiss

function WhatNextBar({ onAddTrigger, onAddStep, onDismiss, hasOtherwise, conditionMode, onHiType }) {
  const [hi, setHi] = useState(0)
  const ref = useRef(null)

  const opts = conditionMode
    ? [
        { key: 'add_cond',     label: '+ and/or',           type: 'condition',    infoType: 'add_cond',  action: onAddTrigger },
        { key: 'action',       label: 'Then',                type: 'action',                              action: () => onAddStep?.('action') },
        { key: 'otherwise-if', label: 'Otherwise, check if', type: 'otherwise-if',                        action: () => onAddStep?.('otherwise-if') },
        ...(!hasOtherwise ? [{ key: 'otherwise', label: 'Otherwise', type: 'otherwise', action: () => onAddStep?.('otherwise') }] : []),
      ]
    : [
        { key: 'or_when',   label: '+ or when', type: 'trigger',   infoType: 'or_when',  action: onAddTrigger },
        { key: 'condition', label: 'Check if',   type: 'condition',                        action: () => onAddStep?.('condition') },
        { key: 'action',    label: 'Then',        type: 'action',                          action: () => onAddStep?.('action') },
        ...(!hasOtherwise ? [{ key: 'otherwise', label: 'Otherwise', type: 'otherwise', action: () => onAddStep?.('otherwise') }] : []),
      ]

  function infoKey(o) { return o?.infoType ?? o?.type }

  // Notify parent of initial highlighted type on mount
  useEffect(() => {
    ref.current?.focus()
    onHiType?.(infoKey(opts[0]))
  }, [])

  function moveHi(next) {
    setHi(next)
    onHiType?.(infoKey(opts[next]))
  }

  function handleKey(e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault(); moveHi((hi + 1) % opts.length)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault(); moveHi((hi - 1 + opts.length) % opts.length)
    } else if (e.key === 'Enter') {
      e.preventDefault(); opts[hi].action()
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault(); onDismiss()
    }
  }

  return (
    <div ref={ref} tabIndex={-1} onKeyDown={handleKey} className="flex flex-wrap items-center gap-2 mt-1 outline-none">
      <span className="text-xs text-gray-300 font-medium tracking-wide">next →</span>
      {opts.map((o, i) => (
        <button
          key={o.key}
          onMouseDown={e => { e.preventDefault(); o.action() }}
          onMouseEnter={() => { moveHi(i) }}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-sm font-medium transition-all ${
            i === hi
              ? WHAT_NEXT_CLS[o.type]
              : 'bg-gray-50 text-gray-400 hover:bg-gray-100'
          }`}
        >
          <Icon type={o.type === 'or_when' ? 'trigger' : o.type} size="sm" />
          <span>{o.label}</span>
          {i === hi && <kbd className="ml-1 text-[10px] opacity-50 font-mono">↵</kbd>}
        </button>
      ))}
    </div>
  )
}

// ─── AddDot ───────────────────────────────────────────────────────────────────

function AddDot({ options, onSelect }) {
  const [open, setOpen]           = useState(false)
  const [hoveredType, setHovered] = useState(null)
  const dropTimer = useRef(null)
  const cardTimer = useRef(null)

  function show() { clearTimeout(dropTimer.current); setOpen(true) }
  function hide() { dropTimer.current = setTimeout(() => setOpen(false), 120) }

  // 80ms grace lets the mouse cross the gap between list and card without the card vanishing
  function cardShow(type) { clearTimeout(cardTimer.current); setHovered(type) }
  function cardHide()     { cardTimer.current = setTimeout(() => setHovered(null), 80) }

  const COLORS = {
    trigger: 'hover:text-blue-500', filter: 'hover:text-cyan-600',
    condition: 'hover:text-amber-500', action: 'hover:text-emerald-600',
    otherwise: 'hover:text-violet-500', 'otherwise-if': 'hover:text-violet-500',
  }

  return (
    <div className="relative inline-flex" onMouseEnter={show} onMouseLeave={hide}>
      <button style={{
        width: 20, height: 20, borderRadius: '50%',
        border: `1.5px dashed ${open ? '#9ca3af' : '#d1d5db'}`,
        color: open ? '#6b7280' : '#d1d5db', background: 'white',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 14, lineHeight: 1, cursor: 'default',
        transition: 'border-color 0.15s, color 0.15s',
      }}>+</button>

      {open && (
        <div className="absolute z-50"
          style={{ top: '100%', left: '50%', transform: 'translateX(-50%)', marginTop: 6 }}
        >
          <div className="relative bg-white rounded-xl py-1 min-w-36"
            style={{
              boxShadow: '0 8px 40px rgba(0,0,0,0.09), 0 2px 8px rgba(0,0,0,0.05)',
              border: '1px solid rgba(0,0,0,0.06)',
            }}
          >
            {options.map(o => (
              <button key={o.type}
                onMouseDown={e => { e.preventDefault(); onSelect(o.type); setOpen(false) }}
                onMouseEnter={() => cardShow(o.type)}
                onMouseLeave={cardHide}
                className={`flex items-center gap-2.5 w-full px-4 py-2 text-sm text-left text-gray-400 hover:bg-gray-50 transition-colors ${COLORS[o.type] ?? ''}`}
              >
                <Icon type={o.type} size="sm" />
                <span>{o.label}</span>
              </button>
            ))}

            {hoveredType && (
              <div
                style={{ position: 'absolute', top: 0, left: '100%', paddingLeft: 8 }}
                onMouseEnter={() => clearTimeout(cardTimer.current)}
                onMouseLeave={cardHide}
              >
                <NodeInfoCard type={hoveredType} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── KBBlank — keyboard-driven typeahead field ────────────────────────────────
//
// Idle:   shows value or placeholder with group-hover dashed underline
// Active: shows inline text input + light dropdown with options
//         ↑↓ navigate · ↵/Tab select+advance · ⌫ on empty → clear+back · Esc dismiss
//
// onNext(newValue) receives the JUST-SELECTED value so callers can make
// advance decisions without reading stale React state (fixes V5's skip-value bug).

const KB_COLORS = {
  blue:    { idle: 'text-blue-500',    active: 'border-blue-400',    hi: 'text-blue-500' },
  amber:   { idle: 'text-amber-500',   active: 'border-amber-400',   hi: 'text-amber-500' },
  emerald: { idle: 'text-emerald-600', active: 'border-emerald-400', hi: 'text-emerald-600' },
  cyan:    { idle: 'text-cyan-600',    active: 'border-cyan-400',    hi: 'text-cyan-600' },
  violet:  { idle: 'text-violet-500',  active: 'border-violet-400',  hi: 'text-violet-500' },
}

function KBBlank({ value, options = [], placeholder, onChange, disabled,
                   isActive, onActivate, onNext, onBack, onPrev, color = 'blue' }) {
  const [query, setQuery] = useState('')
  const [hi, setHi]       = useState(0)
  const inputRef          = useRef(null)
  const c = KB_COLORS[color] ?? KB_COLORS.blue

  const filtered = query
    ? options.filter(o => {
        const l = typeof o === 'string' ? o : (o.label ?? '')
        return l.toLowerCase().includes(query.toLowerCase())
      })
    : options

  useEffect(() => {
    if (isActive && !disabled) { inputRef.current?.focus(); setQuery(''); setHi(0) }
  }, [isActive, disabled])

  useEffect(() => { setHi(0) }, [query])

  function select(opt) {
    const v = typeof opt === 'string' ? opt : (opt.value ?? opt)
    onChange(v)
    setQuery('')
    onNext?.(v)
  }

  function handleKey(e) {
    if (e.key === 'Tab' && e.shiftKey) {
      e.preventDefault()
      onPrev?.()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault(); setHi(i => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault(); setHi(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && filtered[hi]) {
      e.preventDefault(); select(filtered[hi])
    } else if (e.key === 'Tab' && filtered[hi]) {
      e.preventDefault(); select(filtered[hi])
    } else if (e.key === 'Tab') {
      // Tab with no option highlighted — advance to next field with current value
      e.preventDefault(); onNext?.(value)
    } else if (e.key === 'Backspace' && !query) {
      onChange(''); onBack?.()
    } else if (e.key === 'Escape') {
      inputRef.current?.blur(); setQuery('')
    }
  }

  // View mode
  if (disabled) return (
    <span className={`text-2xl leading-none ${value ? 'font-semibold text-gray-900' : 'text-gray-300'}`}>
      {value || placeholder}
    </span>
  )

  // Active — inline input + dropdown
  if (isActive) {
    const w = Math.min(Math.max((query || value || placeholder || '').length * 11 + 20, 60), 280)
    return (
      <span className="relative inline-block">
        <input
          ref={inputRef}
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={handleKey}
          placeholder={value || placeholder}
          style={{ width: w + 'px' }}
          className={`text-2xl font-semibold text-gray-900 outline-none bg-transparent border-b-2 pb-0.5 leading-none placeholder-gray-300 ${c.active}`}
        />

        {filtered.length > 0 && (
          <span className="absolute top-full left-0 mt-2 bg-white rounded-2xl z-50 block overflow-hidden"
            style={{
              minWidth: 200,
              boxShadow: '0 8px 40px rgba(0,0,0,0.09), 0 2px 8px rgba(0,0,0,0.05)',
              border: '1px solid rgba(0,0,0,0.06)',
            }}
          >
            {/* Options */}
            <span className="block max-h-52 overflow-y-auto">
              {filtered.slice(0, 10).map((o, i) => {
                const label = typeof o === 'string' ? o : (o.label ?? o)
                return (
                  <button key={label}
                    onMouseDown={e => { e.preventDefault(); select(o) }}
                    className={`flex items-center justify-between w-full px-4 py-2.5 text-sm text-left transition-colors ${
                      i === hi ? 'bg-gray-50 text-gray-900' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <span>{label}</span>
                    {i === hi && <span className={`text-xs font-mono ml-4 opacity-50 ${c.hi}`}>↵</span>}
                  </button>
                )
              })}
              {filtered.length > 10 && (
                <div className="px-4 py-1.5 text-xs text-gray-300">
                  +{filtered.length - 10} more — keep typing
                </div>
              )}
            </span>
            {/* Keyboard hints — pinned to bottom, small and distinct */}
            <span className="flex items-center gap-2 px-4 py-2 border-t border-gray-50 bg-gray-50/60">
              {[['↑↓','move'], ['↵','select'], ['⇥','next'], ['⇧⇥','back'], ['⌫','clear']].map(([k, l]) => (
                <span key={k} className="flex items-center gap-0.5 text-[10px] text-gray-300 font-mono">
                  <kbd className="px-1 py-0.5 rounded bg-white border border-gray-100 text-gray-400 leading-none">{k}</kbd>
                  <span className="text-gray-200">{l}</span>
                </span>
              ))}
            </span>
          </span>
        )}
      </span>
    )
  }

  // Idle — same visual as V7 Blank (dashed underline on group-hover)
  return (
    <button onClick={onActivate}
      className={`text-2xl leading-none transition-all duration-150 ${
        value
          ? `font-semibold text-gray-900 hover:opacity-60
             group-hover:underline group-hover:underline-offset-[4px]
             group-hover:decoration-1 group-hover:decoration-dashed group-hover:decoration-gray-200`
          : `font-medium ${c.idle} underline underline-offset-[4px] decoration-1 decoration-dashed decoration-current/30 hover:decoration-current/60`
      }`}
    >
      {value || placeholder}
    </button>
  )
}

// ─── NodeInfoCard — info card shown beside the active step ───────────────────

function NodeInfoCard({ type }) {
  const info = NODE_INFO[type]
  const meta = META[type] ?? META.action
  if (!info) return null
  return (
    <div className="w-64 bg-white rounded-2xl p-4"
      style={{ boxShadow: '0 8px 40px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.06)', border: '1px solid rgba(0,0,0,0.06)' }}
    >
      <div className={`flex items-center gap-2 mb-3 ${meta.text}`}>
        <Icon type={type} size="sm" />
        <span className="text-sm font-semibold">{info.label}</span>
      </div>
      {[['When to use', info.when], ['How to use', info.how], ['Output', info.output]].map(([title, body]) => (
        <div key={title} className="mb-2 last:mb-0">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-300 mb-0.5">{title}</p>
          <p className="text-xs text-gray-500 leading-snug">{body}</p>
        </div>
      ))}
    </div>
  )
}

// ─── KBTagInput — comma-separated keyword list (for "contains any of") ─────────
// Shows tags as pills when idle; active shows a text input with comma hint.
// Stored as a comma-separated string: "password,login,access"

function KBTagInput({ value, placeholder, onChange, disabled,
                      isActive, onActivate, onNext, onPrev, color = 'amber' }) {
  const inputRef = useRef(null)
  const c = KB_COLORS[color] ?? KB_COLORS.amber
  const tags = value ? value.split(',').map(s => s.trim()).filter(Boolean) : []

  useEffect(() => {
    if (isActive && !disabled) inputRef.current?.focus()
  }, [isActive, disabled])

  if (disabled) return (
    <span className="flex flex-wrap gap-1">
      {tags.length > 0
        ? tags.map(t => (
            <span key={t} className={`text-sm font-medium px-2 py-0.5 rounded-full ${WHAT_NEXT_CLS[color === 'amber' ? 'condition' : 'filter']}`}>{t}</span>
          ))
        : <span className="text-2xl text-gray-300">{placeholder}</span>
      }
    </span>
  )

  if (isActive) return (
    <span className="relative inline-block">
      <input
        ref={inputRef}
        value={value ?? ''}
        onChange={e => onChange(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); onPrev?.() }
          else if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); onNext?.() }
          else if (e.key === 'Escape') inputRef.current?.blur()
        }}
        placeholder={placeholder}
        className={`text-lg font-medium text-gray-900 outline-none bg-transparent border-b-2 pb-0.5 w-56 leading-none placeholder-gray-300 ${c.active}`}
      />
      <span className="absolute -bottom-5 left-0 text-[10px] text-gray-300 whitespace-nowrap">
        separate with commas · ↵ done
      </span>
    </span>
  )

  return (
    <button onClick={onActivate} className="flex flex-wrap gap-1 items-center">
      {tags.length > 0
        ? tags.map(t => (
            <span key={t} className={`text-sm font-medium px-2 py-0.5 rounded-full transition-all
              group-hover:ring-1 group-hover:ring-dashed group-hover:ring-gray-200
              ${WHAT_NEXT_CLS[color === 'amber' ? 'condition' : 'filter']}`}>{t}</span>
          ))
        : <span className={`text-2xl font-medium ${c.idle} underline underline-offset-[4px] decoration-1 decoration-dashed decoration-current/30 hover:decoration-current/60`}>{placeholder}</span>
      }
    </button>
  )
}

// ─── KBThresholdInput — number + unit picker (for "is within", "is before") ───
// Stored as "30 days" — two parts: number text + unit dropdown

function KBThresholdInput({ value, onChange, disabled,
                            isActive, onActivate, onNext, onPrev, color = 'amber' }) {
  const inputRef = useRef(null)
  const c = KB_COLORS[color] ?? KB_COLORS.amber
  const parts = value ? value.split(' ') : ['', '']
  const num  = parts[0] ?? ''
  const unit = parts.slice(1).join(' ') || ''

  function update(n, u) { onChange([n, u].filter(Boolean).join(' ')) }

  useEffect(() => {
    if (isActive && !disabled) inputRef.current?.focus()
  }, [isActive, disabled])

  if (disabled) return (
    <span className={`text-2xl leading-none ${value ? 'font-semibold text-gray-900' : 'text-gray-300'}`}>
      {value || 'threshold'}
    </span>
  )

  if (isActive) return (
    <span className="inline-flex items-center gap-1">
      <input
        ref={inputRef}
        value={num}
        onChange={e => update(e.target.value, unit)}
        onKeyDown={e => {
          if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); onPrev?.() }
          else if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); onNext?.() }
          else if (e.key === 'Escape') inputRef.current?.blur()
        }}
        placeholder="30"
        style={{ width: 48 }}
        className={`text-2xl font-semibold text-gray-900 outline-none bg-transparent border-b-2 pb-0.5 leading-none placeholder-gray-300 ${c.active}`}
      />
      <select
        value={unit}
        onChange={e => update(num, e.target.value)}
        className={`text-lg font-medium text-gray-700 bg-transparent outline-none border-b-2 pb-0.5 cursor-pointer ${c.active}`}
      >
        <option value="">unit</option>
        {THRESHOLD_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
      </select>
    </span>
  )

  return (
    <button onClick={onActivate}
      className={`text-2xl leading-none transition-all duration-150 ${
        value
          ? `font-semibold text-gray-900 hover:opacity-60
             group-hover:underline group-hover:underline-offset-[4px]
             group-hover:decoration-1 group-hover:decoration-dashed group-hover:decoration-gray-200`
          : `font-medium ${c.idle} underline underline-offset-[4px] decoration-1 decoration-dashed decoration-current/30 hover:decoration-current/60`
      }`}
    >{value || 'threshold'}</button>
  )
}

// ─── KBTextBlank — keyboard free-text field ───────────────────────────────────

function KBTextBlank({ value, placeholder, onChange, disabled,
                       isActive, onActivate, onNext, onPrev, color = 'emerald' }) {
  const inputRef = useRef(null)
  const c = KB_COLORS[color] ?? KB_COLORS.emerald

  useEffect(() => {
    if (isActive && !disabled) inputRef.current?.focus()
  }, [isActive, disabled])

  if (disabled) return (
    <span className={`text-2xl leading-none ${value ? 'font-semibold text-gray-900' : 'text-gray-300'}`}>
      {value || placeholder}
    </span>
  )

  if (isActive) return (
    <input
      ref={inputRef}
      value={value ?? ''}
      onChange={e => onChange(e.target.value)}
      onKeyDown={e => {
        if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); onPrev?.() }
        else if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); onNext?.() }
        else if (e.key === 'Escape') inputRef.current?.blur()
      }}
      placeholder={placeholder}
      className={`text-2xl font-semibold text-gray-900 outline-none bg-transparent border-b-2 pb-0.5 w-44 leading-none placeholder-gray-300 ${c.active}`}
    />
  )

  return (
    <button onClick={onActivate}
      className={`text-2xl leading-none transition-all duration-150 ${
        value
          ? `font-semibold text-gray-900 hover:opacity-60
             group-hover:underline group-hover:underline-offset-[4px]
             group-hover:decoration-1 group-hover:decoration-dashed group-hover:decoration-gray-200`
          : `font-medium ${c.idle} underline underline-offset-[4px] decoration-1 decoration-dashed decoration-current/30 hover:decoration-current/60`
      }`}
    >
      {value || placeholder}
    </button>
  )
}
