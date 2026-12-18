import { useEffect, useState } from 'react'
import { api, getErrorMessage } from '../../api/client'
import StatusBadge from '../StatusBadge'
import { useApp } from '../../context/AppContext'

export default function AdminCateringPanel() {
  const { notify } = useApp()
  const [requests, setRequests] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [eventDateFilter, setEventDateFilter] = useState('')
  const [quotes, setQuotes] = useState({})

  const loadCatering = async () => {
    const params = new URLSearchParams()
    if (statusFilter) params.set('status', statusFilter)
    if (eventDateFilter) params.set('event_date', eventDateFilter)
    const { data } = await api.get(`/api/admin/catering?${params.toString()}`)
    setRequests(data)
    const initial = {}
    data.forEach((r) => {
      initial[r.id] = {
        quoted_amount: r.quoted_amount || '',
        quotation_notes: r.quotation_notes || '',
        advance_amount: r.advance_amount || '0',
        advance_paid: r.advance_paid || '0',
      }
    })
    setQuotes(initial)
  }

  useEffect(() => {
    loadCatering()
  }, [statusFilter, eventDateFilter])

  const updateCatering = async (reqId, statusVal) => {
    const q = quotes[reqId] || {}
    try {
      await api.patch(`/api/admin/catering/${reqId}`, {
        quoted_amount: q.quoted_amount ? Number(q.quoted_amount) : null,
        quotation_notes: q.quotation_notes || '',
        advance_amount: q.advance_amount !== '' ? Number(q.advance_amount) : 0,
        advance_paid: q.advance_paid !== '' ? Number(q.advance_paid) : 0,
        status: statusVal,
      })
      notify(`Catering request updated to ${statusVal}!`)
      loadCatering()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-cream-300 bg-white p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-xl font-bold text-forest-900">Catering Requests &amp; Quotations</h3>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={eventDateFilter}
            onChange={(e) => setEventDateFilter(e.target.value)}
            className="rounded-full border border-cream-300 bg-cream-50 px-3.5 py-1.5 text-xs"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-full border border-cream-300 bg-cream-50 px-3.5 py-1.5 text-xs font-bold"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="quoted">Quoted</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="rounded-2xl border border-cream-300 bg-white p-8 text-center text-sm text-forest-800/75">
          No catering requests match your filters.
        </div>
      ) : (
        requests.map((req) => (
          <div key={req.id} className="rounded-2xl border border-cream-300 bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cream-200 pb-3">
              <div>
                <p className="font-mono text-xs font-bold text-gold-700">{req.request_number}</p>
                <h4 className="font-display text-lg font-bold text-forest-900">
                  {req.event_type} — {req.customer_name} ({req.phone})
                </h4>
                <p className="text-xs text-forest-800/75">
                  Event Date: <strong>{req.event_date}</strong> • Guests: <strong>{req.guest_count}</strong> ({req.group_size_category}) • Diet: {req.dietary_preference}
                </p>
                <p className="text-xs text-forest-800/75 mt-0.5">Location: {req.delivery_location}</p>
                {req.additional_requirements && (
                  <p className="text-xs text-forest-900 mt-1 bg-cream-100 rounded-lg p-2">
                    Notes: {req.additional_requirements}
                  </p>
                )}
              </div>
              <div className="text-right space-y-1">
                <div className="flex items-center gap-2 justify-end">
                  <StatusBadge status={req.status} />
                  <StatusBadge status={req.payment_status} />
                </div>
                {req.quoted_amount && (
                  <p className="text-xs text-forest-800">
                    Remaining Balance: <strong>₹{Number(req.remaining_amount).toFixed(2)}</strong>
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end">
              <div>
                <label className="block text-[11px] font-bold uppercase text-forest-800 mb-1">Quoted Total (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={quotes[req.id]?.quoted_amount ?? ''}
                  onChange={(e) =>
                    setQuotes((prev) => ({
                      ...prev,
                      [req.id]: { ...prev[req.id], quoted_amount: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-forest-800 mb-1">Advance Expected (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={quotes[req.id]?.advance_amount ?? ''}
                  onChange={(e) =>
                    setQuotes((prev) => ({
                      ...prev,
                      [req.id]: { ...prev[req.id], advance_amount: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-forest-800 mb-1">Advance Paid (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={quotes[req.id]?.advance_paid ?? ''}
                  onChange={(e) =>
                    setQuotes((prev) => ({
                      ...prev,
                      [req.id]: { ...prev[req.id], advance_paid: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-bold uppercase text-forest-800 mb-1">Quotation Notes</label>
                <input
                  type="text"
                  placeholder="Included menu items, service terms..."
                  value={quotes[req.id]?.quotation_notes ?? ''}
                  onChange={(e) =>
                    setQuotes((prev) => ({
                      ...prev,
                      [req.id]: { ...prev[req.id], quotation_notes: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateCatering(req.id, 'quoted')}
                className="rounded-full bg-blue-700 hover:bg-blue-800 px-4 py-1.5 text-xs font-bold text-white"
              >
                Send / Update Quote
              </button>
              <button
                type="button"
                onClick={() => updateCatering(req.id, 'confirmed')}
                className="rounded-full bg-emerald-700 hover:bg-emerald-800 px-4 py-1.5 text-xs font-bold text-white"
              >
                Confirm Booking
              </button>
              <button
                type="button"
                onClick={() => updateCatering(req.id, 'completed')}
                className="rounded-full bg-forest-800 hover:bg-forest-900 px-4 py-1.5 text-xs font-bold text-gold-200"
              >
                Mark Completed
              </button>
              <button
                type="button"
                onClick={() => updateCatering(req.id, 'rejected')}
                className="rounded-full bg-red-700 hover:bg-red-800 px-4 py-1.5 text-xs font-bold text-white"
              >
                Reject
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  )
}
