import { useState, useRef, useEffect, Fragment } from 'react'
import {
  MODULES, EVENTS, FIELDS, FIELD_VALUES, OPERATORS,
  ACTION_MODULES, ACTIONS, TEAMS, ROLES,
  SCHEDULE_FREQUENCIES, FIELD_CHANGED_FIELDS,
  NO_VALUE_OPERATORS, MULTI_VALUE_OPERATORS, THRESHOLD_OPERATORS, THRESHOLD_UNITS,
} from '../../data/mockData.js'

// V7 — Flow Icon
//
// V6 + two targeted additions:
//   1. Small step-type icons before each keyword (lightning / diamond / arrow / branch)
//   2. Color on: icons, keywords, rail dots, connector stubs
//
// Layout strategy:
//   Dots and connectors live IN the flex row alongside the sentence text.
//   This means items-center does the vertical alignment automatically —
//   no absolute-positioned DOT_Y guessing that breaks on different fonts/screens.
//
//   Main rail (gray, 1px) — absolute on the container, spans all steps
//   Branch rail (gray, 1px) — absolute per indented step, at BRANCH_X
//   Colored connector (2px) — inline flex item for indented steps
//   Colored dot — inline flex item for every step

// ─── Step metadata ────────────────────────────────────────────────────────────

const META = {
  trigger: {
    text:    'text-blue-500',
    dotHex:  '#3b82f6',
    connHex: '#3b82f6',
    iconBg:  '#eff6ff',   // blue-50 — opaque background masks the rail line
    hoverBg: 'hover:bg-blue-50/40',
  },
  condition: {
    text:    'text-amber-500',
    dotHex:  '#f59e0b',
    connHex: '#f59e0b',
    iconBg:  '#fffbeb',   // amber-50
    hoverBg: 'hover:bg-amber-50/40',
  },
  action: {
    text:    'text-emerald-600',
    dotHex:  '#059669',
    connHex: '#059669',
    iconBg:  '#ecfdf5',   // emerald-50
    hoverBg: 'hover:bg-emerald-50/40',
  },
  otherwise: {
    text:    'text-violet-500',
    dotHex:  '#8b5cf6',
    connHex: '#8b5cf6',
    iconBg:  '#f5f3ff',   // violet-50
    hoverBg: 'hover:bg-violet-50/30',
  },
  'otherwise-if': {
    text: 'text-violet-500', dotHex: '#8b5cf6', iconBg: '#f5f3ff',
    hoverBg: 'hover:bg-violet-50/30',
    connHex: '#8b5cf6',
  },
  filter: {
    text:    'text-cyan-600',
    dotHex:  '#0891b2',
    connHex: '#0891b2',
    iconBg:  '#ecfeff',   // cyan-50
    hoverBg: 'hover:bg-cyan-50/40',
  },
}

const NODE_INFO = {
  trigger: {
    label: 'When', color: 'text-blue-500',
    when:   'Starting point — fires once per matching event or on a schedule',
    how:    'Pick a module + event. Add "or when" for multiple triggers in one node',
    output: 'Starts the workflow. All steps below run for each matching event',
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
  filter: {
    label: 'Only when', color: 'text-cyan-600',
    when:   'Hard gate — if this fails the entire workflow stops. Put it early',
    how:    'Pick field → operator → value. Stack filters for AND logic',
    output: 'Continues if true · Stops the entire workflow if false',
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
    output: 'Runs only when all preceding conditions were false',
  },
  action: {
    label: 'Then', color: 'text-emerald-600',
    when:   'Anything that actually does something — assign, notify, update, create',
    how:    'Pick a category (Assign / Notify / Update…) then the specific action',
    output: 'Executes the action and moves to the next step',
  },
}

// ─── Icons ────────────────────────────────────────────────────────────────────

// size='sm' — inline in keyword text  |  size='rail' — at the rail / branch position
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
      <path d="M3 1v4A2.5 2.5 0 005.5 7.5H9"/>
      <path d="M7 6l2 1.5L7 9"/>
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
//
//  RAIL_X     — center x of the main vertical rail
//  BRANCH_X   — center x of the first branch rail; each deeper level adds LEVEL_STEP
//  ICON_BOX   — badge size; opaque background masks the rail line passing through
//  LEVEL_STEP — horizontal shift per nesting level (= BRANCH_X - RAIL_X = 48px)
//
//  Spacers in the flex row:
//    spacerL = thisRailX - ICON_BOX/2   (left of badge; grows with indent)
//    spacerR = 28 - ICON_BOX/2 = 16px  (right of badge to text; constant for all levels)

const RAIL_X     = 18
const BRANCH_X   = 66    // 48px right of RAIL_X
const ICON_BOX   = 24    // size of the icon badge (square, rounded) — opaque bg masks the rail
const LEVEL_STEP = BRANCH_X - RAIL_X   // 48px horizontal shift per nesting level

// ─── Indent logic ─────────────────────────────────────────────────────────────

function getIndents(steps) {
  // depth tracks the current nesting level:
  //   condition  → depth++ then return new depth (each If enters a deeper level)
  //   otherwise  → depth-- then return new depth (exits one branch level)
  //   action     → return current depth (inherits the branch it's inside)
  //   trigger    → always 0, resets depth
  let depth = 0
  return steps.map(step => {
    if (step.type === 'trigger')   { depth = 0; return 0 }
    if (step.type === 'filter')    { return depth } // sits at current depth, doesn't change it
    if (step.type === 'otherwise-if') { if (depth > 0) depth--; depth++; return depth }
    if (step.type === 'otherwise') { if (depth > 0) depth--; return depth }
    if (step.type === 'condition') { depth++; return depth }
    return depth
  })
}

// ─── Root component ───────────────────────────────────────────────────────────

export default function V7FlowIcon() {
  const [steps, setSteps]       = useState([])
  const [mode, setMode]         = useState('edit')
  const [name, setName]         = useState('Untitled Workflow')
  const [isNaming, setIsNaming] = useState(false)

  const hasTrigger   = steps.some(s => s.type === 'trigger')
  const hasOtherwise = steps.some(s => s.type === 'otherwise')
  const hasAction    = steps.some(s => s.type === 'action' && s.action)
  const isView       = mode === 'view'
  const indents      = getIndents(steps)

  function add(type) { setSteps(s => [...s, { id: `s-${Date.now()}`, type }]) }
  function upd(id, p) { setSteps(s => s.map(x => x.id === id ? { ...x, ...p } : x)) }
  function del(id)   { setSteps(s => s.filter(x => x.id !== id)) }
  function dup(id) {
    setSteps(s => {
      const idx = s.findIndex(x => x.id === id)
      if (idx === -1) return s
      const clone = { ...s[idx], id: `s-${Date.now()}` }
      return [...s.slice(0, idx + 1), clone, ...s.slice(idx + 1)]
    })
  }
  function ins(beforeId, type) {
    setSteps(s => {
      const ns = { id: `s-${Date.now()}`, type }
      if (!beforeId) return [...s, ns]
      const idx = s.findIndex(x => x.id === beforeId)
      return idx === -1 ? [...s, ns] : [...s.slice(0, idx), ns, ...s.slice(idx)]
    })
  }

  return (
    <div className="min-h-[calc(100vh-48px)] bg-white">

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
          <div className="flex items-center gap-3">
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

      {/* Document */}
      <div className="max-w-xl mx-auto px-10 pt-20 pb-40">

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
              Click to start building your workflow
            </p>
          </button>
        )}

        {steps.length === 0 && isView && (
          <p className="text-2xl text-gray-200 font-light">No workflow yet.</p>
        )}

        {/* Flow container */}
        {steps.length > 0 && (
          <div className="relative">

            {/* Main rail — edit mode only; view mode uses per-step segments in FlowStep */}
            {!isView && (
              <div className="absolute pointer-events-none" style={{
                left:       RAIL_X - 0.75 + 'px',
                top:        '28px',
                bottom:     '0',
                width:      '1.5px',
                background: '#d1d5db',
              }} />
            )}

            {/* For view mode: per-level "last step index" so rails end at the right badge.
                Level L's rail ends at the last step that directly connects to it:
                a step at indent=L (continuation) OR at indent=L+1 that is a condition/otherwise-if (L-connector). */}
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
              const indent       = indents[i]
              const nextIndent   = indents[i + 1] ?? 0
              const nextStep     = steps[i + 1]
              const nextStepType = nextStep?.type ?? null
              // Levels that close after this step (branch rail ends here)
              const closing = []
              for (let l = nextIndent + 1; l <= indent; l++) closing.push(l)
              // otherwise-if is a branch boundary: close the current branch level
              // even though nextIndent === indent (same depth, different branch)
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
                  />
                  {/* Branch "+" dots — rendered in the mb-7 gap after the closing step.
                      height:0 takes no space; top:-24px centers the dot in the 28px gap. */}
                  {!isView && closing.map(l => (
                    <div key={l} style={{ height: 0, position: 'relative', zIndex: 5 }}>
                      <div style={{
                        position: 'absolute',
                        left: (RAIL_X + l * LEVEL_STEP - 10) + 'px',
                        top:  '-24px',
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
//
// Key layout approach:
//   The outer div is `position: relative` for the branch rail (absolute).
//   Inside, a `flex items-center` row holds:
//     [spacers + dot/connector] ++ [sentence content]
//   Because everything shares one flex row, items-center aligns the dot,
//   connector, icon, and text to the SAME vertical center — no DOT_Y math.
//
// All steps use the same spacerL + badge + spacerR prefix.
// L-shaped connectors for If steps are absolute divs — not in the flex row.

function FlowStep({ step, stepIndex, indent, nextIndent, nextStepType, isLast, lastRailIdxByLevel, isView, allSteps, onUpdate, onDelete, onDuplicate }) {
  const [hovered,      setHovered]      = useState(false)
  const [showCard,     setShowCard]     = useState(false)
  const [hoverSubType, setHoverSubType] = useState(null)
  const cardTimer = useRef(null)
  const meta          = META[step.type] ?? META.action
  const isIndented    = indent > 0
  const isBranchEntry = isIndented && (step.type === 'condition' || step.type === 'otherwise-if')

  // Dynamic X positions — each level shifts right by LEVEL_STEP (48px)
  //   level 0 → RAIL_X=18   (main)
  //   level 1 → 66           (first If)
  //   level 2 → 114          (nested If)  etc.
  const thisRailX = RAIL_X + indent * LEVEL_STEP         // badge center X at this level
  const prevRailX = RAIL_X + (indent - 1) * LEVEL_STEP  // parent level rail center X

  // Spacers — spacerR is always 28-12=16px (text always 28px after badge center, same for all levels)
  const spacerL = thisRailX - ICON_BOX / 2   // left of badge
  const spacerR = 28 - ICON_BOX / 2          // right of badge to text = 16px (constant)

  // Branch rails — one per active level (1..indent)
  // Each level gets its own 2px vertical line:
  //   • isEntry: this step IS the If that opened that level → top starts at badge center (24px)
  //   • continuation: top:0, connects from the entry step's rail above
  //   • height extends calc(100%+28px) if the next step still has that level active,
  //     or 50% / calc(50%-24px) to stop at the badge center of the last step in the group
  const ICON_Y = 24  // badge center from step div top: py-2(8) + marginTop(4) + half(12)

  const branchRails = Array.from({ length: indent }, (_, i) => {
    const level    = i + 1
    const railX    = RAIL_X + level * LEVEL_STEP
    const isEntry  = indent === level && (step.type === 'condition' || step.type === 'otherwise-if')
    const continues = nextIndent >= level && !(nextStepType === 'otherwise-if' && level === indent)
    const top = isEntry ? ICON_Y + 'px' : '0'

    let bottom, height
    if (!isView) {
      // Edit mode: extend to bridge gap (AddDot sits mid-gap on closing)
      bottom = continues ? '-28px' : '-14px'
    } else {
      // View mode: stop at the last step each level directly connects to
      const lastForLevel = lastRailIdxByLevel?.[level] ?? -1
      if (stepIndex > lastForLevel) return null       // beyond last — don't draw
      if (stepIndex === lastForLevel) {
        if (isEntry) return null                      // zero-length entry at terminus
        height = ICON_Y + 'px'                       // end exactly at badge center
      } else {
        bottom = '-28px'                              // bridge gap to next step
      }
    }
    return { level, railX, top, bottom, height }
  }).filter(Boolean)

  return (
    <div
      className={`relative group mb-7 rounded-xl transition-colors duration-150 ${!isView ? meta.hoverBg : ''}`}
      onMouseEnter={() => { setHovered(true); cardTimer.current = setTimeout(() => setShowCard(true), 400) }}
      onMouseLeave={() => { setHovered(false); clearTimeout(cardTimer.current); setShowCard(false) }}
    >
      {/* Straight vertical rails — one per active nesting level, all same 1.5px gray */}
      {branchRails.map(({ level, railX, top, bottom, height }) => (
        <div key={level} className="absolute pointer-events-none" style={{
          left:       railX - 0.75 + 'px',
          top,        bottom,  height,
          width:      '1.5px',
          background: '#d1d5db',
          zIndex:     0,
        }} />
      ))}

      {/* View-mode main rail segment: ends at the last step that directly connects to the main rail */}
      {isView && (() => {
        const lastForMain = lastRailIdxByLevel?.[0] ?? -1
        // Trigger only draws if there are steps below it on the main rail
        if (step.type === 'trigger' && stepIndex >= lastForMain) return null
        if (stepIndex > lastForMain) return null      // beyond last main-rail step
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

      {/* L-shaped connector for If (condition) steps.
          Replaces the old colored horizontal line with a gray curved elbow:
          a vertical segment at prevRailX (top → badge center) bends right into
          a horizontal segment ending at the badge left edge.
          border-bottom-left-radius gives the smooth curve at the corner.
          The L sits on top of the straight continuation rail, forming a clean fork. */}
      {isBranchEntry && (
        <div className="absolute pointer-events-none" style={{
          left:                   prevRailX - 0.75 + 'px',
          top:                    0,
          width:                  LEVEL_STEP - ICON_BOX / 2 + 1 + 'px',  // prevRailX → badge left edge
          height:                 ICON_Y + 'px',
          borderLeft:             '1.5px solid #d1d5db',
          borderBottom:           '1.5px solid #d1d5db',
          borderBottomLeftRadius: '10px',
          zIndex:                 1,   // above straight rails so corner renders cleanly
        }} />
      )}

      {/* Flex row: items-start pins badges to top; marginTop on badge aligns to first text line */}
      <div className="relative flex items-start py-2" style={{ zIndex: 2 }}>

        {/* All steps: spacer → badge → spacer  (If steps no longer need a flex-row connector) */}
        <div className="flex-shrink-0" style={{ width: spacerL }} />
        <IconBadge type={step.type} meta={meta} />
        <div className="flex-shrink-0" style={{ width: spacerR }} />

        {/* Sentence content — grows to fill remaining width */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2 leading-none flex-1 min-w-0">
          {step.type === 'trigger'      && <TriggerLine    step={step} isView={isView} onUpdate={onUpdate}
            onSubHover={t => setHoverSubType(t)} onSubLeave={() => setHoverSubType(null)} />}
          {step.type === 'filter'       && <FilterLine     step={step} isView={isView} onUpdate={onUpdate} allSteps={allSteps} />}
          {step.type === 'condition'    && <ConditionLine  step={step} isView={isView} onUpdate={onUpdate} allSteps={allSteps}
            onSubHover={t => setHoverSubType(t)} onSubLeave={() => setHoverSubType(null)} />}
          {step.type === 'otherwise-if' && <OtherwiseIfLine step={step} isView={isView} onUpdate={onUpdate} allSteps={allSteps}
            onSubHover={t => setHoverSubType(t)} onSubLeave={() => setHoverSubType(null)} />}
          {step.type === 'action'       && <ActionLine     step={step} isView={isView} onUpdate={onUpdate} />}
          {step.type === 'otherwise'    && <OtherwiseLine />}
        </div>

        {/* Duplicate + Delete */}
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

      {/* Info card — appears on 400ms hover; sub-action hover swaps content instantly */}
      {(showCard || hoverSubType) && !isView && (
        <div className="absolute left-full top-0 ml-3 z-50 pointer-events-none">
          <NodeInfoCard type={hoverSubType ?? step.type} />
        </div>
      )}
    </div>
  )
}

// ─── Keyword with icon ────────────────────────────────────────────────────────

// IconBadge — 24×24px rounded square with an opaque tinted background.
// The opaque background is the key: it masks the rail/branch line that passes through,
// so the icon appears to sit ON the line rather than have the line pass through it.
// marginTop: 4 aligns the badge center (4+12=16px from row content) with text-2xl center.
function IconBadge({ type, meta }) {
  return (
    <span
      className={`flex-shrink-0 flex items-center justify-center ${meta.text}`}
      style={{
        width:        ICON_BOX,
        height:       ICON_BOX,
        marginTop:    4,
        borderRadius: 6,
        background:   meta.iconBg,
        flexShrink:   0,
        position:     'relative',
        zIndex:       2,   // above the branch rail (z:0) so background masks the line
      }}
    >
      <Icon type={type} size="rail" />
    </span>
  )
}

// ─── NodeInfoCard — pure card render, used in AddDot dropdown ─────────────────

function NodeInfoCard({ type }) {
  const info = NODE_INFO[type]
  // or_when/add_cond share icons/colors with their parent types
  const iconType = type === 'or_when' ? 'trigger' : type === 'add_cond' ? 'condition' : type
  const meta = META[iconType] ?? META.action
  if (!info) return null
  return (
    <div className="w-64 bg-white rounded-2xl p-4"
      style={{ boxShadow: '0 8px 40px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.06)', border: '1px solid rgba(0,0,0,0.06)' }}
    >
      <div className={`flex items-center gap-2 mb-3 ${meta.text}`}>
        <Icon type={iconType} size="sm" />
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

// Icon is shown at the rail position — no need to repeat it before the keyword text.
function KW({ type, children }) {
  const meta = META[type] ?? META.action
  return (
    <span className={`text-2xl font-medium leading-none ${meta.text}`}>
      {children}
    </span>
  )
}

function Glue({ children }) {
  return <span className="text-xl font-light text-gray-300 leading-none">{children}</span>
}

// ─── Sentence line components ─────────────────────────────────────────────────

function TriggerLine({ step, isView, onUpdate, onSubHover, onSubLeave }) {
  // step.triggers is the canonical list; fall back to legacy top-level fields for old data
  const triggers = step.triggers?.length > 0
    ? step.triggers
    : [{ module: step.module ?? '', event: step.event ?? '', changedField: step.changedField ?? '' }]

  function upd(i, patch) {
    onUpdate({ triggers: triggers.map((t, j) => j === i ? { ...t, ...patch } : t) })
  }

  return (
    <div className="flex flex-col gap-2 flex-1">
      {triggers.map((t, i) => {
        const isSchedule = t.module === 'Schedule'
        const events = t.module ? (EVENTS[t.module] ?? []) : []
        const needsChangedField = t.event === 'field changed' || t.event === 'status changed to'
        const changedFieldOptions = t.event === 'field changed'
          ? (FIELD_CHANGED_FIELDS[t.module] ?? [])
          : (t.event === 'status changed to' ? (FIELD_VALUES['Status'] ?? []) : [])
        return (
          <div key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {i === 0
              ? <KW type="trigger">When</KW>
              : <span className="text-base font-medium text-blue-300 select-none" style={{ minWidth: 28 }}>or</span>
            }
            <Blank value={t.module} options={MODULES} placeholder="module"
              onChange={v => upd(i, { module: v, event: '', changedField: '' })} disabled={isView} />
            {isSchedule ? (
              <Blank value={t.event} options={SCHEDULE_FREQUENCIES} placeholder="frequency"
                onChange={v => upd(i, { event: v, changedField: '' })} disabled={!t.module || isView} />
            ) : (
              <Blank value={t.event} options={events} placeholder="event"
                onChange={v => upd(i, { event: v, changedField: '' })} disabled={!t.module || isView} />
            )}
            {needsChangedField && <>
              {t.event === 'field changed' && <Glue>on</Glue>}
              <Blank value={t.changedField} options={changedFieldOptions} placeholder="field"
                onChange={v => upd(i, { changedField: v })} disabled={!t.event || isView} />
            </>}
            {!isView && triggers.length > 1 && (
              <button
                onClick={() => onUpdate({ triggers: triggers.filter((_, j) => j !== i) })}
                className="text-gray-300 hover:text-gray-500 text-sm leading-none transition-colors"
              >×</button>
            )}
          </div>
        )
      })}
      {!isView && (
        <button
          onClick={() => onUpdate({ triggers: [...triggers, { module: '', event: '', changedField: '' }] })}
          onMouseEnter={() => onSubHover?.('or_when')}
          onMouseLeave={() => onSubLeave?.()}
          className="text-xs text-gray-300 hover:text-blue-400 transition-colors text-left mt-0.5"
        >+ or when</button>
      )}
    </div>
  )
}

function FilterLine({ step, isView, onUpdate, allSteps }) {
  const trigger  = allSteps.find(s => s.type === 'trigger')
  const mod      = trigger?.triggers?.[0]?.module ?? trigger?.module
  const flist    = mod ? (FIELDS[mod] ?? []) : Object.values(FIELDS).flat()
  const fvals    = step.field ? (FIELD_VALUES[step.field] ?? []) : []
  const needsVal = step.operator && !NO_VALUE_OPERATORS.includes(step.operator)

  return (<>
    <KW type="filter">Only when</KW>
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

function ConditionLine({ step, isView, onUpdate, allSteps, onSubHover, onSubLeave }) {
  // step.conditions is canonical; fall back to legacy single-field shape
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

  return (
    <div className="flex flex-col gap-2 flex-1">
      {conditions.map((c, i) => {
        const fvals       = c.field ? (FIELD_VALUES[c.field] ?? []) : []
        const needsVal    = c.operator && !NO_VALUE_OPERATORS.includes(c.operator)
        const isMulti     = c.operator && MULTI_VALUE_OPERATORS.includes(c.operator)
        const isThreshold = c.operator && THRESHOLD_OPERATORS.includes(c.operator)
        return (
          <div key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {i === 0 ? (
              <KW type="condition">Check if</KW>
            ) : (
              /* AND / OR toggle pill — clicking flips the global logic for all pairs */
              <button
                onClick={() => !isView && onUpdate({ logic: logic === 'and' ? 'or' : 'and' })}
                title="Click to switch between AND / OR"
                className={`text-xs font-semibold px-2 py-0.5 rounded-md transition-colors select-none ${
                  isView ? 'cursor-default' : 'cursor-pointer hover:scale-105'
                } ${
                  logic === 'and'
                    ? 'bg-amber-50 text-amber-400 hover:bg-amber-100'
                    : 'bg-violet-50 text-violet-400 hover:bg-violet-100'
                }`}
              >{logic}</button>
            )}
            <Blank value={c.field} options={flist} placeholder="field"
              onChange={v => updC(i, { field: v, operator: '', value: '' })} disabled={isView} />
            <Blank value={c.operator} options={OPERATORS} placeholder="is"
              onChange={v => updC(i, { operator: v, value: '' })} disabled={!c.field || isView} />
            {needsVal && isMulti && (
              <TextBlank value={c.value ?? ''} placeholder="value1, value2, …"
                onChange={v => updC(i, { value: v })} disabled={isView} wide />
            )}
            {needsVal && isThreshold && (
              <>
                <TextBlank value={c.value ?? ''} placeholder="number"
                  onChange={v => updC(i, { value: v })} disabled={isView} />
                <Blank value={c.unit ?? ''} options={THRESHOLD_UNITS} placeholder="unit"
                  onChange={v => updC(i, { unit: v })} disabled={isView} />
              </>
            )}
            {needsVal && !isMulti && !isThreshold && (
              fvals.length > 0
                ? <Blank value={c.value} options={fvals} placeholder="value"
                    onChange={v => updC(i, { value: v })} disabled={isView} />
                : <TextBlank value={c.value ?? ''} placeholder="value"
                    onChange={v => updC(i, { value: v })} disabled={isView} />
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
      {!isView && (
        <button
          onClick={() => onUpdate({ conditions: [...conditions, { field: '', operator: '', value: '' }] })}
          onMouseEnter={() => onSubHover?.('add_cond')}
          onMouseLeave={() => onSubLeave?.()}
          className="text-xs text-gray-300 hover:text-amber-500 transition-colors text-left mt-0.5"
        >+ condition</button>
      )}
      {!isView && (
        <p className="text-[10px] text-gray-300 mt-2 leading-tight">
          ↓ skips this branch if false — main flow continues below
        </p>
      )}
    </div>
  )
}

function ActionLine({ step, isView, onUpdate }) {
  const acts       = step.module ? (ACTIONS[step.module] ?? []) : []
  const sel        = acts.find(a => a.label === step.action)
  const hideModule = !!(step.action && step.module && step.action.toLowerCase().startsWith(step.module.toLowerCase()))

  return (<>
    <KW type="action">Then</KW>
    {!hideModule && <Blank value={step.module} options={ACTION_MODULES} placeholder="category"
      onChange={v => onUpdate({ module: v, action: '', params: {} })} disabled={isView} />}
    <Blank value={step.action} options={acts.map(a => a.label)} placeholder="action"
      onChange={v => onUpdate({ action: v, params: {} })} disabled={!step.module || isView} />

    {sel?.fields?.includes('team_or_user') && <>
      <Glue>to</Glue>
      <Blank value={step.params?.team_or_user} options={[...TEAMS, ...ROLES]} placeholder="team or user"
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
        options={FIELD_VALUES['Status']}
        placeholder="status"
        onChange={v => onUpdate({ params: { ...step.params, status: v } })} disabled={isView} />
    </>}
    {sel?.fields?.includes('priority') && <>
      <Glue>to</Glue>
      <Blank value={step.params?.priority}
        options={FIELD_VALUES['Priority']}
        placeholder="priority"
        onChange={v => onUpdate({ params: { ...step.params, priority: v } })} disabled={isView} />
    </>}
    {sel?.fields?.includes('category') && <>
      <Glue>to</Glue>
      <Blank value={step.params?.category}
        options={FIELD_VALUES['Category']}
        placeholder="category"
        onChange={v => onUpdate({ params: { ...step.params, category: v } })} disabled={isView} />
    </>}
    {sel?.fields?.includes('change_type') && <>
      <Glue>of type</Glue>
      <Blank value={step.params?.change_type}
        options={FIELD_VALUES['Change Type']}
        placeholder="change type"
        onChange={v => onUpdate({ params: { ...step.params, change_type: v } })} disabled={isView} />
    </>}
    {sel?.fields?.includes('asset_type') && <>
      <Glue>of type</Glue>
      <Blank value={step.params?.asset_type}
        options={FIELD_VALUES['Asset Type']}
        placeholder="asset type"
        onChange={v => onUpdate({ params: { ...step.params, asset_type: v } })} disabled={isView} />
    </>}
    {sel?.fields?.includes('recipient') && <>
      <Glue>to</Glue>
      <Blank value={step.params?.recipient}
        options={[...ROLES, ...TEAMS]}
        placeholder="recipient"
        onChange={v => onUpdate({ params: { ...step.params, recipient: v } })} disabled={isView} />
    </>}
    {sel?.fields?.includes('subject') && <>
      <Glue>about</Glue>
      <TextBlank value={step.params?.subject ?? ''} placeholder="subject"
        onChange={v => onUpdate({ params: { ...step.params, subject: v } })} disabled={isView} />
    </>}
    {sel?.fields?.includes('summary') && <>
      <Glue>—</Glue>
      <TextBlank value={step.params?.summary ?? ''} placeholder="summary"
        onChange={v => onUpdate({ params: { ...step.params, summary: v } })} disabled={isView} wide />
    </>}
    {sel?.fields?.includes('department') && <>
      <Glue>in</Glue>
      <Blank value={step.params?.department}
        options={FIELD_VALUES['Department'] ?? []}
        placeholder="department"
        onChange={v => onUpdate({ params: { ...step.params, department: v } })} disabled={isView} />
    </>}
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

function OtherwiseIfLine({ step, isView, onUpdate, allSteps, onSubHover, onSubLeave }) {
  // step.conditions is canonical; fall back to legacy single-field shape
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

  return (
    <div className="flex flex-col gap-2 flex-1">
      {conditions.map((c, i) => {
        const fvals       = c.field ? (FIELD_VALUES[c.field] ?? []) : []
        const needsVal    = c.operator && !NO_VALUE_OPERATORS.includes(c.operator)
        const isMulti     = c.operator && MULTI_VALUE_OPERATORS.includes(c.operator)
        const isThreshold = c.operator && THRESHOLD_OPERATORS.includes(c.operator)
        return (
          <div key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {i === 0 ? (
              <span className="flex items-center gap-1.5">
                <KW type="otherwise">Otherwise,</KW>
                <KW type="condition">check if</KW>
              </span>
            ) : (
              /* AND / OR toggle pill — clicking flips the global logic for all pairs */
              <button
                onClick={() => !isView && onUpdate({ logic: logic === 'and' ? 'or' : 'and' })}
                title="Click to switch between AND / OR"
                className={`text-xs font-semibold px-2 py-0.5 rounded-md transition-colors select-none ${
                  isView ? 'cursor-default' : 'cursor-pointer hover:scale-105'
                } ${
                  logic === 'and'
                    ? 'bg-amber-50 text-amber-400 hover:bg-amber-100'
                    : 'bg-violet-50 text-violet-400 hover:bg-violet-100'
                }`}
              >{logic}</button>
            )}
            <Blank value={c.field} options={flist} placeholder="field"
              onChange={v => updC(i, { field: v, operator: '', value: '' })} disabled={isView} />
            <Blank value={c.operator} options={OPERATORS} placeholder="is"
              onChange={v => updC(i, { operator: v, value: '' })} disabled={!c.field || isView} />
            {needsVal && isMulti && (
              <TextBlank value={c.value ?? ''} placeholder="value1, value2, …"
                onChange={v => updC(i, { value: v })} disabled={isView} wide />
            )}
            {needsVal && isThreshold && (
              <>
                <TextBlank value={c.value ?? ''} placeholder="number"
                  onChange={v => updC(i, { value: v })} disabled={isView} />
                <Blank value={c.unit ?? ''} options={THRESHOLD_UNITS} placeholder="unit"
                  onChange={v => updC(i, { unit: v })} disabled={isView} />
              </>
            )}
            {needsVal && !isMulti && !isThreshold && (
              fvals.length > 0
                ? <Blank value={c.value} options={fvals} placeholder="value"
                    onChange={v => updC(i, { value: v })} disabled={isView} />
                : <TextBlank value={c.value ?? ''} placeholder="value"
                    onChange={v => updC(i, { value: v })} disabled={isView} />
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
      {!isView && (
        <button
          onClick={() => onUpdate({ conditions: [...conditions, { field: '', operator: '', value: '' }] })}
          onMouseEnter={() => onSubHover?.('add_cond')}
          onMouseLeave={() => onSubLeave?.()}
          className="text-xs text-gray-300 hover:text-amber-500 transition-colors text-left mt-0.5"
        >+ condition</button>
      )}
    </div>
  )
}

// ─── AddDot ───────────────────────────────────────────────────────────────────
//
// Dashed "+" circle at the end of a rail line. Dim by default, highlights on
// hover, shows a small popover with step-type options on click.

function AddDot({ options, onSelect }) {
  const [open, setOpen]           = useState(false)
  const [hoveredType, setHovered] = useState(null)
  const dropTimer = useRef(null)
  const cardTimer = useRef(null)

  function show() { clearTimeout(dropTimer.current); setOpen(true) }
  function hide() { dropTimer.current = setTimeout(() => setOpen(false), 120) }

  // 80ms timer lets mouse cross the gap between list and card without the card vanishing
  function cardShow(type) { clearTimeout(cardTimer.current); setHovered(type) }
  function cardHide()     { cardTimer.current = setTimeout(() => setHovered(null), 80) }

  const COLORS = {
    trigger:        'hover:text-blue-500',
    filter:         'hover:text-cyan-600',
    condition:      'hover:text-amber-500',
    action:         'hover:text-emerald-600',
    otherwise:      'hover:text-violet-500',
    'otherwise-if': 'hover:text-violet-500',
  }

  return (
    <div className="relative inline-flex" onMouseEnter={show} onMouseLeave={hide}>
      <button
        style={{
          width: 20, height: 20, borderRadius: '50%',
          border: `1.5px dashed ${open ? '#9ca3af' : '#d1d5db'}`,
          color:  open ? '#6b7280' : '#d1d5db',
          background: 'white',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, lineHeight: 1, cursor: 'default',
          transition: 'border-color 0.15s, color 0.15s',
        }}
      >+</button>

      {open && (
        /* Outer wrapper is only as wide as the option list — card is absolutely
           positioned inside so it doesn't affect translateX(-50%) centering */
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

            {/* Card sits to the right — absolute so it never shifts the option list */}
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

// ─── TipBtn — button with an instant CSS tooltip ─────────────────────────────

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

  if (disabled) return (
    <span className={`text-2xl leading-none ${value ? 'font-semibold text-gray-900' : 'text-gray-200'}`}>
      {value || placeholder}
    </span>
  )

  return (
    <span ref={ref} className="relative inline-block">
      <button
        onClick={() => setOpen(o => !o)}
        className={`text-2xl leading-none transition-all duration-150 ${
          value
            ? 'font-semibold text-gray-900 hover:opacity-50 group-hover:underline group-hover:underline-offset-[4px] group-hover:decoration-1 group-hover:decoration-dashed group-hover:decoration-gray-200'
            : 'font-medium text-blue-500 underline underline-offset-[4px] decoration-1 decoration-dashed decoration-blue-200/70 hover:decoration-blue-300'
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
              <button key={v} onMouseDown={e => { e.preventDefault(); select(v) }}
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

  if (disabled) return (
    <span className={`text-2xl leading-none ${value ? 'font-semibold text-gray-900' : 'text-gray-200'}`}>
      {value || placeholder}
    </span>
  )

  if (editing) return (
    <input autoFocus value={value}
      onChange={e => onChange(e.target.value)}
      onBlur={() => setEditing(false)}
      onKeyDown={e => e.key === 'Enter' && setEditing(false)}
      placeholder={placeholder}
      className={`text-2xl font-semibold text-gray-900 border-b border-gray-300 outline-none bg-transparent pb-0.5 placeholder-gray-300 leading-none ${wide ? 'w-56' : 'w-36'}`}
    />
  )

  return (
    <button onClick={() => setEditing(true)}
      className={`text-2xl leading-none text-left transition-all duration-150 ${
        value
          ? 'font-semibold text-gray-900 hover:opacity-50 group-hover:underline group-hover:underline-offset-[4px] group-hover:decoration-1 group-hover:decoration-dashed group-hover:decoration-gray-200'
          : 'font-medium text-blue-500 underline underline-offset-[4px] decoration-1 decoration-dashed decoration-blue-200/70 hover:decoration-blue-300'
      }`}
    >
      {value || placeholder}
    </button>
  )
}
