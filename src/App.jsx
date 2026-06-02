import { useState } from 'react'
import V1LinearSentence from './variants/v1-linear-sentence/V1LinearSentence.jsx'
import V2CardWizard from './variants/v2-card-wizard/V2CardWizard.jsx'
import V4Editorial from './variants/v4-editorial/V4Editorial.jsx'
import V5Keyboard from './variants/v5-keyboard/V5Keyboard.jsx'
import V6FlowLine from './variants/v6-flow-line/V6FlowLine.jsx'
import V7FlowIcon from './variants/v7-flow-icon/V7FlowIcon.jsx'
import V8FlowIcon from './variants/v8-keyboard-flow/V8FlowIcon.jsx'

const VARIANTS = [
  {
    id: 'v8',
    label: 'V8 — Keyboard Flow',
    description: 'V7 visual + V5 keyboard-first: typeahead fields, ↑↓/↵ navigation, no bracket placeholders',
    component: V8FlowIcon,
  },
  {
    id: 'v7',
    label: 'V7 — Flow Icon',
    description: 'V6 + step-type icons and color on dots, keywords, and branch connectors',
    component: V7FlowIcon,
  },
  {
    id: 'v5',
    label: 'V5 — Keyboard',
    description: 'Full keyboard flow — type to filter, ↑↓ navigate, ↵ select, Tab advances',
    component: V5Keyboard,
  },
  {
    id: 'v4',
    label: 'V4 — Editorial',
    description: 'Pill tokens, large bold keywords, rich visual hierarchy',
    component: V4Editorial,
  },
  {
    id: 'v6',
    label: 'V6 — Flow Line',
    description: 'Apple-minimal + vertical rail spine, branches indent right for If/Otherwise',
    component: V6FlowLine,
  },
  {
    id: 'v2',
    label: 'V2 — Card Wizard',
    description: 'Traditional card-per-step (status quo comparison)',
    component: V2CardWizard,
  },
  {
    id: 'v1',
    label: 'V1 — Sentence',
    description: 'Linguistic sentence-based builder — click blanks to fill inline',
    component: V1LinearSentence,
  },
]

export default function App() {
  const [activeVariant, setActiveVariant] = useState('v8')
  const ActiveComponent = VARIANTS.find(v => v.id === activeVariant).component

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-screen-2xl mx-auto px-4 h-12 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <span className="text-sm font-semibold text-gray-900 tracking-tight">Workflow Builder</span>
            <span className="text-xs text-gray-400 hidden sm:block">Design Experiment</span>
          </div>
          <div className="flex items-center gap-1">
            {VARIANTS.map(v => (
              <button
                key={v.id}
                onClick={() => setActiveVariant(v.id)}
                title={v.description}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-all ${
                  activeVariant === v.id
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Active variant */}
      <ActiveComponent />
    </div>
  )
}
