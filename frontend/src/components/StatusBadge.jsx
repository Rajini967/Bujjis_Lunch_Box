const STYLE_MAP = {
  pending: 'bg-amber-100 text-amber-900 border-amber-300',
  pending_payment: 'bg-amber-100 text-amber-900 border-amber-300',
  cod_pending: 'bg-amber-100 text-amber-900 border-amber-300',
  quoted: 'bg-blue-100 text-blue-900 border-blue-300',
  confirmed: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  approved: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  active: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  paid: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  collected: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  preparing: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  ready: 'bg-teal-100 text-teal-900 border-teal-300',
  packed: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  partial: 'bg-sky-100 text-sky-900 border-sky-300',
  out_for_delivery: 'bg-purple-100 text-purple-900 border-purple-300',
  scheduled: 'bg-slate-100 text-slate-800 border-slate-300',
  delivered: 'bg-forest-100 text-forest-900 border-forest-300',
  completed: 'bg-forest-100 text-forest-900 border-forest-300',
  paused: 'bg-orange-100 text-orange-900 border-orange-300',
  expired: 'bg-stone-200 text-stone-700 border-stone-300',
  rejected: 'bg-red-100 text-red-900 border-red-300',
  cancelled: 'bg-red-100 text-red-900 border-red-300',
  failed: 'bg-red-100 text-red-900 border-red-300',
}

export default function StatusBadge({ status }) {
  const key = (status || 'pending').toLowerCase()
  const style = STYLE_MAP[key] || 'bg-stone-100 text-stone-800 border-stone-300'
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${style}`}
    >
      {key.replace(/_/g, ' ')}
    </span>
  )
}
