import StepDot from '../../../components/StepDot.jsx'
import { FIELDS, OPERATORS, FIELD_VALUES, NO_VALUE_OPERATORS } from '../../../data/mockData.js'

export default function ConditionStep({ step, isActive, isViewMode, onClick, onDelete, onUpdate }) {
  const { field, operator, value, conjunction } = step
  const isConfigured = field && operator && (value || NO_VALUE_OPERATORS.includes(operator))
  const fieldValues = FIELD_VALUES[field] ?? []

  return (
    <div
      className={`group flex items-start gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all ml-6 ${
        isActive ? 'bg-amber-50 ring-1 ring-amber-200' : 'hover:bg-gray-50'
      }`}
      onClick={onClick}
    >
      {/* Connector line */}
      <div className="flex flex-col items-center gap-0 flex-shrink-0 mt-0.5">
        <StepDot type="condition" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="font-semibold text-amber-700">Check if</span>

          {field ? (
            <span className="text-gray-700 font-medium">{field}</span>
          ) : (
            !isViewMode && <span className="text-gray-400 italic">[choose field]</span>
          )}

          {operator && field && (
            <span className="text-gray-500">{operator}</span>
          )}

          {value && (
            <span className="text-gray-800 font-medium">{value}</span>
          )}
        </div>

        {!isViewMode && !isConfigured && (
          <p className="text-xs text-gray-400 mt-0.5">Actions below run only when this is true</p>
        )}

        {/* AND / OR add buttons */}
        {isConfigured && !isViewMode && (
          <div className="mt-1.5 flex items-center gap-2">
            <button className="text-xs text-gray-400 hover:text-amber-600 transition-colors font-medium border border-dashed border-gray-200 hover:border-amber-300 px-2 py-0.5 rounded">
              + AND condition
            </button>
            <button className="text-xs text-gray-400 hover:text-amber-600 transition-colors font-medium border border-dashed border-gray-200 hover:border-amber-300 px-2 py-0.5 rounded">
              + OR condition
            </button>
          </div>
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
