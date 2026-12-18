import { useEffect, useState } from 'react'
import { CalendarDays, CheckCircle2, Clock, IndianRupee, PartyPopper, ShoppingBag } from 'lucide-react'
import { api, getErrorMessage } from '../../api/client'
import StatusBadge from '../StatusBadge'

export default function AdminOverviewPanel({ onNavigateTab }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await api.get('/api/admin/dashboard')
        setData(res.data)
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load dashboard summary.'))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="h-28 rounded-2xl bg-cream-200 animate-pulse" />
        ))}
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-300 bg-red-50 p-6 text-sm text-red-900">
        {error || 'Unable to load dashboard.'}
      </div>
    )
  }

  const cards = [
    { label: "Today's Total Orders", value: data.todays_orders, icon: ShoppingBag, tab: 'orders', accent: 'text-forest-800' },
    { label: 'Pending Orders', value: data.pending_orders, icon: Clock, tab: 'orders', accent: 'text-amber-700' },
    { label: 'Completed Orders', value: data.completed_orders, icon: CheckCircle2, tab: 'orders', accent: 'text-emerald-700' },
    { label: "Today's Sales", value: `₹${(data.todays_sales ?? data.todays_revenue ?? 0).toFixed(0)}`, icon: IndianRupee, tab: 'orders', accent: 'text-forest-900' },
    { label: 'Active Subscriptions', value: data.active_subscriptions, icon: CalendarDays, tab: 'subscriptions', accent: 'text-emerald-800' },
    { label: 'Upcoming Catering Bookings', value: data.upcoming_catering_bookings ?? data.pending_catering_requests, icon: PartyPopper, tab: 'catering', accent: 'text-gold-700' },
  ]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => onNavigateTab && onNavigateTab(c.tab)}
            className="text-left rounded-2xl border border-cream-300 bg-white p-5 shadow-sm hover:border-gold-500 transition flex items-start justify-between"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-forest-700/80">{c.label}</p>
              <p className={`font-display text-3xl font-bold mt-1.5 ${c.accent}`}>{c.value}</p>
            </div>
            <div className="rounded-xl bg-cream-100 p-2.5 border border-cream-200">
              <c.icon className={`h-5 w-5 ${c.accent}`} />
            </div>
          </button>
        ))}
      </div>

      {/* COD Collection Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase text-amber-800">Pending COD Collection</p>
            <p className="text-xs text-amber-900/75 mt-0.5">Cash awaiting collection from delivered/active COD orders</p>
          </div>
          <p className="font-display text-2xl font-bold text-amber-950">₹{Number(data.revenue_cod_pending || 0).toFixed(2)}</p>
        </div>
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase text-emerald-800">Total COD Cash Collected</p>
            <p className="text-xs text-emerald-900/75 mt-0.5">Confirmed cash payments marked Paid by admin</p>
          </div>
          <p className="font-display text-2xl font-bold text-emerald-950">₹{Number(data.revenue_collected || 0).toFixed(2)}</p>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl border border-cream-300 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-forest-900">Recent Orders</h2>
          <button
            type="button"
            onClick={() => onNavigateTab && onNavigateTab('orders')}
            className="text-xs font-bold text-forest-800 hover:underline"
          >
            View All Orders &rarr;
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream-100 uppercase text-forest-800">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Payment Status</th>
                <th className="px-4 py-3">Order Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {data.recent_orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-forest-700">No orders placed yet.</td>
                </tr>
              ) : (
                data.recent_orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-mono font-bold">{o.order_number}</td>
                    <td className="px-4 py-3">{o.customer_name}</td>
                    <td className="px-4 py-3 font-bold">₹{o.total_amount.toFixed(2)}</td>
                    <td className="px-4 py-3 uppercase font-semibold">{o.payment_method}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.payment_status} /></td>
                    <td className="px-4 py-3"><StatusBadge status={o.order_status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
