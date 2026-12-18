import { useEffect, useState } from 'react'
import { Eye, Search, UserCheck, UserX, X } from 'lucide-react'
import { api, getErrorMessage } from '../../api/client'
import ConfirmDialog from '../ConfirmDialog'
import StatusBadge from '../StatusBadge'
import { useApp } from '../../context/AppContext'

export default function AdminCustomersPanel({ globalSearch = '' }) {
  const { notify } = useApp()
  const [customers, setCustomers] = useState([])
  const [search, setSearch] = useState(globalSearch)
  const [statusFilter, setStatusFilter] = useState('')
  const [detail, setDetail] = useState(null)
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onConfirm: null })

  useEffect(() => {
    setSearch(globalSearch)
  }, [globalSearch])

  const loadCustomers = async () => {
    const params = new URLSearchParams()
    if (search.trim()) params.set('search', search.trim())
    if (statusFilter !== '') params.set('is_active', statusFilter)
    const { data } = await api.get(`/api/admin/customers?${params.toString()}`)
    setCustomers(data)
  }

  useEffect(() => {
    loadCustomers()
  }, [search, statusFilter])

  const toggleStatus = (cust) => {
    setConfirmState({
      open: true,
      title: cust.is_active ? 'Disable Customer Account' : 'Enable Customer Account',
      message: `Are you sure you want to ${cust.is_active ? 'disable' : 'enable'} ${cust.full_name}'s account?`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }))
        try {
          await api.patch(`/api/admin/customers/${cust.id}/status`, { is_active: !cust.is_active })
          notify(`Customer ${cust.is_active ? 'disabled' : 'enabled'}.`)
          loadCustomers()
          if (detail?.profile?.id === cust.id) openDetail(cust.id)
        } catch (err) {
          notify(getErrorMessage(err), 'error')
        }
      },
    })
  }

  const openDetail = async (id) => {
    try {
      const { data } = await api.get(`/api/admin/customers/${id}`)
      setDetail(data)
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-cream-300 bg-white p-4 shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-forest-700/60 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search customer name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-full border border-cream-300 bg-cream-50 pl-9 pr-4 py-2 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-full border border-cream-300 bg-cream-50 px-4 py-2 text-xs font-bold"
        >
          <option value="">All Accounts</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-cream-300 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-cream-100 uppercase text-forest-800">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Subscriptions</th>
              <th className="px-4 py-3">Total Spend</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-200">
            {customers.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-forest-700">No customers found.</td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-bold text-forest-900">{c.full_name}</td>
                  <td className="px-4 py-3">
                    <p>{c.email}</p>
                    <p className="text-forest-700">{c.phone}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold">{c.orders_count}</td>
                  <td className="px-4 py-3 font-semibold">{c.subscriptions_count}</td>
                  <td className="px-4 py-3 font-bold">₹{c.total_spent.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 font-bold ${c.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                      {c.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-4 py-3 space-x-2">
                    <button type="button" onClick={() => openDetail(c.id)} className="inline-flex items-center gap-1 font-bold text-forest-800 hover:underline">
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                    <button type="button" onClick={() => toggleStatus(c)} className="inline-flex items-center gap-1 font-bold text-amber-800 hover:underline">
                      {c.is_active ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                      {c.is_active ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Customer 360 Detail Modal */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/70 p-4">
          <div className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between border-b border-cream-200 pb-3">
              <div>
                <h3 className="font-display text-2xl font-bold text-forest-900">{detail.profile.full_name}</h3>
                <p className="text-xs text-forest-700">{detail.profile.email} • {detail.profile.phone}</p>
              </div>
              <button type="button" onClick={() => setDetail(null)} className="p-1 text-stone-500">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-forest-800 mb-2">Saved Addresses ({detail.addresses.length})</h4>
              <div className="grid gap-2 sm:grid-cols-2">
                {detail.addresses.map((a) => (
                  <div key={a.id} className="rounded-xl border border-cream-200 bg-cream-50 p-3 text-xs">
                    <p className="font-bold">{a.label} {a.is_default && '(Default)'}</p>
                    <p>{a.address_line1}, {a.city} - {a.postal_code}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-forest-800 mb-2">Order History ({detail.orders.length})</h4>
              <div className="space-y-2">
                {detail.orders.map((o) => (
                  <div key={o.id} className="rounded-xl border border-cream-200 p-3 text-xs flex justify-between items-center">
                    <span><strong>{o.order_number}</strong> • {new Date(o.created_at).toLocaleDateString()}</span>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={o.order_status} />
                      <span className="font-bold">₹{Number(o.total_amount).toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-forest-800 mb-2">Subscriptions ({detail.subscriptions.length})</h4>
              <div className="space-y-2">
                {detail.subscriptions.map((s) => (
                  <div key={s.id} className="rounded-xl border border-cream-200 p-3 text-xs flex justify-between items-center">
                    <span><strong>{s.subscription_number}</strong> • {s.plan?.name} ({s.start_date} to {s.end_date})</span>
                    <StatusBadge status={s.status} />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-forest-800 mb-2">Catering History ({detail.catering_requests.length})</h4>
              <div className="space-y-2">
                {detail.catering_requests.map((c) => (
                  <div key={c.id} className="rounded-xl border border-cream-200 p-3 text-xs flex justify-between items-center">
                    <span><strong>{c.request_number}</strong> • {c.event_type} ({c.guest_count} guests)</span>
                    <StatusBadge status={c.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel="Confirm"
        danger={false}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  )
}
