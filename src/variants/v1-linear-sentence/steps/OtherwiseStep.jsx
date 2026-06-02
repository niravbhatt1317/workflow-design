import StepDot from '../../../components/StepDot.jsx'

export default function OtherwiseStep({ step, isViewMode, onDelete }) {
  return (
    <div className="group flex items-center gap-3 px-3 py-2 my-1">
      <StepDot type="otherwise" size="sm" />
      <span className="text-sm font-semibold text-purple-600">Otherwise</span>
      <div className="flex-1 border-t border-dashed border-purple-200" />
      {!isViewMode && (
        <button
          onClick={onDelete}
          className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-all text-sm"
        >×</button>
      )}
    </div>
  )
}
