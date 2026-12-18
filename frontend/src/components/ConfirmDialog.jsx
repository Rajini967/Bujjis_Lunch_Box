import { AlertTriangle } from 'lucide-react'

export default function ConfirmDialog({
  open,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  danger = true,
  onConfirm,
  onCancel,
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-cream-300 bg-white p-6 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div className={`rounded-full p-2 shrink-0 ${danger ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-forest-900">{title}</h3>
            <p className="text-sm text-forest-800/80 mt-1">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-cream-300 bg-cream-50 px-4 py-2 text-xs font-bold text-forest-800 hover:bg-cream-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-full px-5 py-2 text-xs font-bold text-white transition ${
              danger ? 'bg-red-700 hover:bg-red-800' : 'bg-forest-800 hover:bg-forest-900'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
