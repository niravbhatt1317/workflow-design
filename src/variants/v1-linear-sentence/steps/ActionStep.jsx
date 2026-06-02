import StepDot from '../../../components/StepDot.jsx'
import InlinePill from '../../../components/InlinePill.jsx'

export default function ActionStep({ step, isActive, isViewMode, onClick, onDelete, onUpdate }) {
  const { action, module: mod, params = {} } = step
  const isConfigured = action

  // Build readable summary sentence
  function buildSentence() {
    if (!action) return null
    let sentence = action
    if (params.team_or_user) sentence += ` ${params.team_or_user}`
    if (params.channel) sentence += ` ${params.channel}`
    if (params.recipient) sentence += ` ${params.recipient}`
    if (params.status) sentence += ` ${params.status}`
    return sentence
  }

  const sentence = buildSentence()

  // Check if message/body has tokens
  const messageParam = params.message || params.body || ''
  const tokenizedMessage = messageParam
    ? messageParam.split(/(\{[^}]+\})/g).map((part, i) =>
        part.startsWith('{') ? (
          <InlinePill key={i} label={part} variant="token" />
        ) : (
          <span key={i}>{part}</span>
        )
      )
    : null

  return (
    <div
      className={`group flex items-start gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
        isActive ? 'bg-green-50 ring-1 ring-green-200' : 'hover:bg-gray-50'
      }`}
      onClick={onClick}
    >
      <div className="flex-shrink-0 mt-0.5">
        <StepDot type="action" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="font-semibold text-green-700">Then</span>
          {sentence ? (
            <span className="text-gray-800">{sentence}</span>
          ) : (
            !isViewMode && <span className="text-gray-400 italic">[choose action]</span>
          )}
        </div>

        {/* Token message preview */}
        {tokenizedMessage && (
          <div className="mt-1 flex flex-wrap items-center gap-0.5 text-xs text-gray-500 pl-0">
            {tokenizedMessage}
          </div>
        )}

        {!isViewMode && !isConfigured && (
          <p className="text-xs text-gray-400 mt-0.5">Define what happens next</p>
        )}
      </div>

      {!isViewMode && (
        <button
          onClick={e => { e.stopPropagation(); onDelete() }}
          className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-all flex-shrink-0 text-sm"
        >×</button>
      )}
    </div>
  )
}
