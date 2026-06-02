**On session start:** If `HANDOFF.md` exists in this directory, read it before anything else.

# Workflow Builder — Design Experiment

## What this is

A React + Tailwind design exploration app comparing 8 visual/interaction approaches to building ITSM workflows. The core thesis: most ITSM workflow tools are built for power users; the real opportunity is a **linguistic, sentence-based interface** where workflows read like plain English (`When X / Check if Y / Then Z`).

No backend. No routing library. Pure React 18 + Vite + Tailwind CSS 3.

**Dev server:** `npm run dev` → `localhost:5173`
**Build check:** `npm run build`

**GitHub repo:** https://github.com/niravbhatt1317/workflow-design
**Live site:** https://niravbhatt1317.github.io/workflow-design/
**Deploy:** Automatic via GitHub Actions on every push to `main` (`.github/workflows/deploy.yml`). Vite `base` is set to `/workflow-design/`.

---

## Reference documents (`ref_files/`)

All research that informs design decisions lives here. Read these before proposing structural changes.

| File | What it covers |
|---|---|
| `ref_files/Workflow Builders Optimize for the Wrong 20 percent of Use Cases_ ITSM Competitive Analysis.pdf` | Competitive analysis of 7 ITSM platforms (AtomicWork, DevRev, Freshservice, JSM, Stack AI, Attio, Workflow86). Core finding: all tools are built for the complex 20% and ignore the simple 80%. |
| `ref_files/UX Strategy for an ITSM Workflow Builder.pdf` | 7 design principles, popover interaction model, linear vs. tree view coexistence, progressive complexity strategy, node-type guidance. |
| `ref_files/Language Design Strategy for Linear ITSM Workflow Builders.pdf` | Full language system — exact terminology, microcopy per state (empty/partial/complete), multi-branch "Based on" pattern, nested logic readability, end-to-end workflow narrative examples. |
| `ref_files/Wireframe-Ready UX Guidance for Linear Workflow Builder.pdf` | Concrete interaction rules: attach-vs-separate threshold, trigger block structure, inline vs. popover decision matrix, step-type-specific interaction tables, action panel wireframes. |
| `ref_files/Workflow Use Cases.docx` | 14 ITSM use cases the builder must handle (P1 auto-assign, category routing, requester department routing, SLA escalation, keyword categorization, status updates, problem creation, asset updates, change blackout windows, bulk priority, laptop allocation, change creation, CAB routing, warranty reminders). |

---

## Key research findings (baked into all design decisions)

### The 80/20 mismatch (Competitive Analysis doc)
Every competitor optimizes for the 20% of complex workflows while forcing simple 80% through power-user interfaces. Complexity is introduced at Step 1 — simple workflows are treated as degenerate cases of complex ones. **This is the central opportunity.**

### 7 design principles (UX Strategy doc)
1. **Describe-first, structure-second** — express intent before confronting structure
2. **Smart defaults carry 80% of workflows** — pre-filled values, one-click templates
3. **Progressive disclosure, max 2 levels** — never go deeper; complexity beyond 2 levels belongs in tree view
4. **Visual metaphor consistency** — same color/icon/shape in every view and state
5. **Branching as exception, not fork** — branches are "conditional interruptions" to the main path
6. **Errors are first-class UI** — color-coded status, click-through history (not log archaeology)
7. **Names and documentation** — auto-generate meaningful defaults; warn for generic names on complex flows

### Complexity thresholds (Wireframe doc + UX Strategy doc)
- **1–2 conditions** → attach inline to trigger as pills
- **3+ conditions OR nested logic** → promote to separate `Check if` step
- **First branch added** → show toast: "Tree View available for visualizing branches"
- **8–10 steps OR loops/parallel branches** → contextual prompt to switch to Tree View
- **4+ triggers** → collapse with "+N more" affordance

### Simulation and debugging gaps (Competitive Analysis doc)
No competitor offers "what-if" simulation before execution. DevRev has the best debugging (click-through runs, AI error explanations). Freshservice is worst (only orchestration nodes logged, 30-day expiry). **Opportunity: show predicted execution path before saving.**

---

## Language system

This is non-negotiable. Every component must use this exact vocabulary.

### Terminology table
| Role | Use | Avoid |
|---|---|---|
| Trigger | "When [event]" | "On", "Start when", "Trigger" |
| Multiple triggers | "When any of the following occur:" | "OR trigger", "Multi-trigger" |
| Condition | "Check if [condition]" | "If", "Check whether", "Based on" |
| Alternative branch | "Otherwise" | "Else", "If not" |
| Chained condition | "Otherwise, check if [condition]" | "Else if" |
| Filter (stop logic) | "Only when [condition]" | "Continue if", "Filter by" |
| Actions header | "Then" | "Do", "Take action:", "Execute" |
| Action pattern | "[Verb] [object]" | "Action 1", "Step 2" |

### Action verb vocabulary (controlled — do not add new verbs without reason)
`Create` · `Update` · `Assign` · `Send` · `Add` · `Remove` · `Set` · `Get` · `Wait` · `Run`

### Microcopy: 3 required states per step type

**Trigger:**
- Empty: `When... / ↳ Choose what starts this workflow`
- Partial: `When an Incident event occurs... / ↳ Which event?`
- Complete: `When a high-priority incident is created in the Support queue`

**Condition:**
- Empty: `Check if... / ↳ Add a condition`
- Partial: `Check if priority is... / ↳ Select value`
- Complete: `Check if priority is critical AND assignee is empty`

**Action:**
- Empty: `Then... / ↳ Choose what happens`
- Partial: `Then assign incident to... / ↳ Select team or user`
- Complete: `Then assign incident to On-Call Team`

### Multi-branch routing pattern (Language Design doc)
For switch/case logic, use: `Based on [field], when [value]:` — NOT "Case 1, Case 2":
```
Based on incident priority:
  When critical → Escalate to on-call team
  When high → Assign to senior technician
  When medium or low → Add to standard queue
  Otherwise → Route to triage
```

### Edit mode vs. View mode language
- **Edit mode** — scaffolding, helper text, placeholders, `+ AND` / `+ OR` buttons visible
- **View mode** — clean narrative only; helper text hidden; empty/incomplete steps removed

---

## Project structure

```
ref_files/           ← Research documents (see table above)
src/
├── App.jsx                          # Top nav + variant switcher (useState, no router)
├── main.jsx
├── index.css
├── data/
│   └── mockData.js                  # ALL shared data — never put data logic in components
├── components/                      # Shared UI atoms (V1–V3 only)
│   ├── InlinePill.jsx
│   ├── StepDot.jsx
│   └── WorkflowSummary.jsx
└── variants/
    ├── v1-linear-sentence/V1LinearSentence.jsx   # Click-inline sentence builder
    ├── v2-card-wizard/V2CardWizard.jsx            # Traditional card-per-step (contrast)
    ├── v3-minimal-dark/V3MinimalDark.jsx          # V1 + dark visual theme
    ├── v4-editorial/V4Editorial.jsx               # Pill tokens, large bold keywords
    ├── v5-keyboard/V5Keyboard.jsx                 # Full keyboard, typeahead fields
    ├── v6-flow-line/V6FlowLine.jsx                # Vertical rail, indented branches
    ├── v7-flow-icon/V7FlowIcon.jsx                # PRIMARY — V6 + colored icons per step type
    └── v8-keyboard-flow/V8FlowIcon.jsx            # PRIMARY — V7 visual + V5 keyboard interaction
```

**V7 and V8 are the primary focus.** V1–V6 are contrast/reference variants.

---

## Data model (`src/data/mockData.js`)

### Trigger data
- `MODULES` — `['Incident', 'Service Request', 'Change Request', 'Asset', 'Problem', 'Schedule']`
- `EVENTS[module]` — event list per module (e.g. `'is created'`, `'field changed'`)
- `FIELD_CHANGED_FIELDS[module]` — 3rd picker when event = `'field changed'`
- `SCHEDULE_FREQUENCIES` — used when module = `'Schedule'` (replaces events)

### Condition data
- `FIELDS[module]` — filterable fields per trigger module
- `OPERATORS` — all comparison operators
- `NO_VALUE_OPERATORS` — `['is empty', 'is not empty', 'exists']` — no value field needed
- `MULTI_VALUE_OPERATORS` — `['contains any of']` — tag/comma input
- `THRESHOLD_OPERATORS` — `['is within', 'is before', 'is after']` — date threshold input
- `FIELD_VALUES` — dropdown options keyed by field name (Priority, Status, Category…)

### Action data
- `ACTION_MODULES` — `['Assign', 'Notify', 'Update', 'Create', 'Search', 'System']`
- `ACTIONS[module]` — array of `{ label: string, fields: string[] }` per category
- `TEAMS`, `ROLES` — value lists for `team_or_user` / `recipient` params

### Step shape (in-memory)
```js
// Trigger
{ id, type: 'trigger', module, event, changedField,
  triggers: [{ module, event, changedField }]  // multi-trigger OR rows
}
// Condition / Otherwise-if
{ id, type: 'condition' | 'otherwise-if',
  conditions: [{ field, operator, value, join: 'AND'|'OR' }]
}
// Filter
{ id, type: 'filter', field, operator, value }
// Otherwise
{ id, type: 'otherwise' }
// Action
{ id, type: 'action', module, action, params: { [fieldName]: value } }
```

---

## V7 architecture (`src/variants/v7-flow-icon/V7FlowIcon.jsx`)

Single large file — all components co-located. Click-based interaction.

### Layout constants
```js
const RAIL_X     = 18    // main rail center X
const BRANCH_X   = 66    // first branch rail center X (48px right of RAIL_X)
const ICON_BOX   = 24    // icon badge size; opaque bg masks rail line through it
const LEVEL_STEP = 48    // horizontal shift per nesting level
const ICON_Y     = 24    // badge center Y from step div top (py-2=8 + marginTop=4 + half=12)
```

### Indent logic (`getIndents`)
- `trigger` → depth=0, returns 0
- `filter` → returns current depth (no change)
- `condition` → depth++, returns new depth
- `otherwise-if` → depth--, depth++, returns depth (same level as its condition)
- `otherwise` → depth--, returns new depth
- `action` → returns current depth (inherits branch)

### Rail termination (view mode)
`lastRailIdxByLevel[L]` = last step index where `indent===L OR (indent===L+1 AND type∈{condition, otherwise-if})`.
Computed with an IIFE inside the render JSX, passed down as a prop to each `FlowStep`.
- Level 0 = main gray rail
- Level 1+ = branch rails at increasingly indented X positions

### `FlowStep` props
```js
{ step, stepIndex, indent, nextIndent, nextStepType, isLast,
  lastRailIdxByLevel, isView, allSteps, onUpdate, onDelete, onDuplicate }
```

### Branch rail `isEntry` concept
A branch rail at level L on a step is an "entry" when `indent === level && (type === condition || type === otherwise-if)`. Entry rails start at `ICON_Y` (not top:0) and never extend below icon center.

### `NodeInfoCard` (hover tooltip, right of step)
- Shows on step hover with 400ms delay (uses `cardTimer` ref)
- `hoverSubType` state overrides card content while hovering sub-action links:
  - `+or when` → `onSubHover('or_when')` → card shows `or_when` info
  - `+condition` → `onSubHover('add_cond')` → card shows `add_cond` info
- Card reverts when mouse leaves the sub-action link

### ActionLine — `hideModule` rule
When `step.action.toLowerCase().startsWith(step.module.toLowerCase())` → hide the module `Blank`.
- "Assign to user or group" → `Then Assign to user or group to Network Support Group` ✓
- "Notify requester" → `Then Notify requester saying...` ✓
- "Update status to" → `Then Update status to In Progress` ✓

### Step type colors
| Type | Color |
|---|---|
| trigger | blue-500 |
| condition / otherwise-if | amber-500 |
| action | emerald-600 |
| otherwise | violet-500 |
| filter | cyan-600 |

---

## V8 architecture (`src/variants/v8-keyboard-flow/V8FlowIcon.jsx`)

Everything from V7, plus keyboard-first interaction. Same rail/indent logic.

### Keyboard model
- One "active field" at a time — string ID: `'action_module'`, `'action_action'`, `'action_param_team_or_user'`, `'cond_field_0'`, `'cond_op_0'`, `'cond_val_0'`, etc.
- `KBBlank` — typeahead dropdown: type to filter, ↑↓ navigate, ↵ select, Backspace clear
- `KBTextBlank` — free-text input, ↵ confirms and advances to next field
- `getFirstField(step)` — returns first incomplete field ID; called when step is clicked to activate
- Callback chain: `onNext` → `onBack` → `onPrev` → `onContinue` → `onActivate`

### `WhatNextBar`
Bottom panel showing `NODE_INFO` for the active step + keyboard shortcuts.

### `activeStep` + `activeField`
Both in root component state. Clicking a step → `setActiveStep(id)` + `setActiveField(getFirstField(step))`. Tab/Enter advance; Escape clears.

### `INLINE_PARAM_FIELDS`
Only specific action param fields render inline in the sentence. Others are dropped.

---

## Step menu

Both V7 and V8 show a `+` button below the last step (and between steps in edit mode).
Available types depend on workflow state:
- `trigger` — if no trigger exists yet
- `filter` — always (recommended early in workflow)
- `condition` — always
- `otherwise-if` — only after a condition exists
- `otherwise` — only once, after a condition exists
- `action` — always

---

## Edit mode vs. View mode

- **Edit mode** — blanks, placeholders, `+` buttons, sub-action links, node info cards, hover affordances
- **View mode** — clean sentence only; incomplete steps hidden; rails terminate correctly; no edit controls

Toggle: top-right `Edit / View` button in each variant.

---

## Key implementation decisions (do not undo without reason)

1. **`bottom: -Npx` not `height: calc(100% + N)` for rail lines** — percentage height on absolutely-positioned elements inside auto-height containers resolves unpredictably (often to a large ancestor). `bottom` is always relative to the actual rendered bottom edge.

2. **`lastRailIdxByLevel` via IIFE in render** — computed inline, not in state, to avoid stale closure issues with the step array.

3. **`hideModule` in ActionLine** — suppresses module blank when action label starts with module name. Applied in both V7 and V8. V8's `onBack` always activates `'action_module'` regardless of `hideModule` at call time (clearing action re-shows the module blank on next render).

4. **All data in `mockData.js`** — component files import data only; no data logic lives in components.

5. **No router** — `App.jsx` uses `useState` for variant switching.

6. **No test suite** — design prototype; verify in browser.

7. **Single-file variants** — V7 and V8 are each one large file with all components co-located. This is intentional for a design prototype — easier to experiment without cross-file coordination overhead.
