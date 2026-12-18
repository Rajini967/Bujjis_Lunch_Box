import { useEffect, useState } from 'react'
import { Printer, Search, X } from 'lucide-react'
import { api, getErrorMessage } from '../../api/client'
import StatusBadge from '../StatusBadge'
import { useApp } from '../../context/AppContext'

const LIFECYCLE_STEPS = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered']

export default function AdminOrdersPanel({ globalSearch = '' }) {
  const { notify } = useApp()
  const [orders, setOrders] = useState([])
  const [areas, setAreas] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [search, setSearch] = useState(globalSearch)
  const [loading, setLoading] = useState(true)
  const [invoiceData, setInvoiceData] = useState(null)
  const [assignments, setAssignments] = useState({})

  useEffect(() => {
    setSearch(globalSearch)
  }, [globalSearch])

  const loadOrders = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter) params.set('order_status', statusFilter)
      if (dateFrom) params.set('start_date', dateFrom)
      if (dateTo) params.set('end_date', dateTo)
      if (search.trim()) params.set('search', search.trim())

      const [ordRes, areaRes] = await Promise.all([
        api.get(`/api/admin/orders?${params.toString()}`),
        api.get('/api/admin/delivery-areas'),
      ])
      setOrders(ordRes.data)
      setAreas(areaRes.data)
      const map = {}
      ordRes.data.forEach((o) => {
        map[o.id] = {
          delivery_person: o.assigned_delivery_person || '',
          delivery_area: o.delivery_area || '',
        }
      })
      setAssignments(map)
    } catch (err) {
      notify(getErrorMessage(err, 'Failed to load orders.'), 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [statusFilter, dateFrom, dateTo, search])

  const updateOrder = async (orderId, orderStatus, deliveryStatus = null) => {
    const assign = assignments[orderId] || {}
    try {
      await api.patch(`/api/admin/orders/${orderId}`, {
        order_status: orderStatus,
        delivery_status: deliveryStatus,
        assigned_delivery_person: assign.delivery_person || undefined,
        delivery_area: assign.delivery_area || undefined,
        tracking_notes: `Order marked ${orderStatus.replace(/_/g, ' ')}`,
      })
      notify(`Order updated to ${orderStatus.replace(/_/g, ' ')}`)
      loadOrders()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  const markOrderPaid = async (order) => {
    try {
      await api.patch(`/api/admin/orders/${order.id}`, {
        order_status: order.order_status,
        payment_status: 'paid',
        tracking_notes: 'Cash collected (COD marked Paid)',
      })
      notify(`Payment marked Paid for ${order.order_number}`)
      loadOrders()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  const openInvoice = async (orderId) => {
    try {
      const { data } = await api.get(`/api/admin/orders/${orderId}/invoice`)
      setInvoiceData(data)
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-4">
      {/* Search & Date/Status Filters */}
      <div className="rounded-2xl border border-cream-300 bg-white p-4 shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-forest-700/60 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by order ID, customer name, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-full border border-cream-300 bg-cream-50 pl-9 pr-4 py-2 text-xs"
          />
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <span className="font-bold text-forest-800">From:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-full border border-cream-300 bg-cream-50 px-3 py-1.5 text-xs"
          />
          <span className="font-bold text-forest-800">To:</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-full border border-cream-300 bg-cream-50 px-3 py-1.5 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-full border border-cream-300 bg-cream-50 px-4 py-2 text-xs font-bold text-forest-900"
        >
          <option value="">All Statuses</option>
          {[...LIFECYCLE_STEPS, 'rejected', 'cancelled'].map((s) => (
            <option key={s} value={s}>{s.replace(/_/g, ' ').toUpperCase()}</option>
          ))}
        </select>
        {(dateFrom || dateTo || statusFilter || search) && (
          <button
            type="button"
            onClick={() => {
              setDateFrom('')
              setDateTo('')
              setStatusFilter('')
              setSearch('')
            }}
            className="text-xs font-bold text-red-700 hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 rounded-2xl bg-cream-200 animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-cream-300 bg-white p-8 text-center text-sm text-forest-800/75">
          No orders found matching your filters.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="rounded-2xl border border-cream-300 bg-white p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cream-200 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-sm font-bold text-forest-900">{order.order_number}</p>
                    <span className="text-[11px] font-semibold uppercase rounded bg-cream-100 px-2 py-0.5 text-forest-800">
                      {order.meal_slot}
                    </span>
                    <span className="text-[11px] font-semibold uppercase rounded bg-emerald-50 px-2 py-0.5 text-emerald-800 border border-emerald-200">
                      COD
                    </span>
                  </div>
                  <p className="text-xs text-forest-900 mt-1">
                    <strong>{order.customer?.full_name}</strong> • Phone: <strong>{order.customer?.phone}</strong> • {new Date(order.created_at).toLocaleString()}
                  </p>
                  <p className="text-xs text-forest-700 mt-0.5">
                    Address: {order.delivery_address_snapshot?.address_line1}
                    {order.delivery_address_snapshot?.landmark ? ` (${order.delivery_address_snapshot.landmark})` : ''}, {order.delivery_address_snapshot?.city} - {order.delivery_address_snapshot?.postal_code}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={order.order_status} />
                  <StatusBadge status={order.payment_status} />
                  {order.payment_status !== 'paid' && order.payment_status !== 'collected' && (
                    <button
                      type="button"
                      onClick={() => markOrderPaid(order)}
                      className="rounded-full bg-emerald-700 hover:bg-emerald-800 px-3 py-1 text-[11px] font-bold text-white"
                    >
                      Mark Paid
                    </button>
                  )}
                  <span className="text-base font-bold text-forest-900">₹{Number(order.total_amount).toFixed(2)}</span>
                  <button
                    type="button"
                    onClick={() => openInvoice(order.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-forest-700 px-3 py-1 text-xs font-bold text-forest-900 hover:bg-forest-50"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Invoice
                  </button>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-12 items-center">
                <div className="lg:col-span-4 text-xs space-y-1">
                  {order.items.map((it) => (
                    <div key={it.id} className="flex justify-between">
                      <span>{it.item_name} &times; {it.quantity}</span>
                      <span className="font-semibold">₹{Number(it.line_total).toFixed(2)}</span>
                    </div>
                  ))}
                  {order.customer_notes && (
                    <p className="text-[11px] text-amber-800 bg-amber-50 rounded px-2 py-1 mt-1">
                      Note: {order.customer_notes}
                    </p>
                  )}
                </div>

                <div className="lg:col-span-3 grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Delivery Person"
                    value={assignments[order.id]?.delivery_person ?? ''}
                    onChange={(e) =>
                      setAssignments((p) => ({
                        ...p,
                        [order.id]: { ...p[order.id], delivery_person: e.target.value },
                      }))
                    }
                    className="rounded-lg border border-cream-300 bg-cream-50 px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={assignments[order.id]?.delivery_area ?? ''}
                    onChange={(e) =>
                      setAssignments((p) => ({
                        ...p,
                        [order.id]: { ...p[order.id], delivery_area: e.target.value },
                      }))
                    }
                    className="rounded-lg border border-cream-300 bg-cream-50 px-2 py-1.5 text-xs"
                  >
                    <option value="">Area</option>
                    {areas.map((a) => (
                      <option key={a.id} value={a.name}>{a.name}</option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-5 flex flex-wrap justify-end gap-1.5">
                  {order.order_status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateOrder(order.id, 'confirmed', 'scheduled')}
                        className="rounded-full bg-emerald-700 px-3 py-1 text-[11px] font-bold text-white"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => updateOrder(order.id, 'rejected')}
                        className="rounded-full bg-red-700 px-3 py-1 text-[11px] font-bold text-white"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {['confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered'].map((step) => (
                    <button
                      key={step}
                      type="button"
                      onClick={() => updateOrder(order.id, step, step === 'confirmed' ? 'scheduled' : step)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold border transition capitalize ${
                        order.order_status === step
                          ? 'bg-forest-800 text-gold-200 border-forest-800'
                          : 'bg-cream-50 text-forest-800 border-cream-300 hover:border-gold-400'
                      }`}
                    >
                      {step.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Printable Order Invoice Modal */}
      {invoiceData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest-950/75 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between border-b border-cream-200 pb-3 print:hidden">
              <h3 className="font-display text-lg font-bold text-forest-900">Order Invoice</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 rounded-full bg-forest-800 px-4 py-1.5 text-xs font-bold text-gold-200"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </button>
                <button type="button" onClick={() => setInvoiceData(null)} className="p-1 text-stone-500">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div className="flex justify-between">
                <div>
                  <p className="font-display text-xl font-bold text-forest-900">{invoiceData.business.name}</p>
                  <p className="text-forest-700">{invoiceData.business.address}</p>
                  <p className="text-forest-700">{invoiceData.business.phone} • {invoiceData.business.email}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-forest-900">{invoiceData.order.order_number}</p>
                  <p>{new Date(invoiceData.order.created_at).toLocaleString()}</p>
                  <p className="uppercase font-bold mt-0.5">COD ({invoiceData.order.payment_status})</p>
                </div>
              </div>

              <div className="rounded-xl bg-cream-50 p-3 border border-cream-200">
                <p className="font-bold text-forest-900">Billed To: {invoiceData.customer.full_name} ({invoiceData.customer.phone})</p>
                <p className="text-forest-800/80">
                  {invoiceData.order.delivery_address_snapshot?.address_line1}, {invoiceData.order.delivery_address_snapshot?.city} - {invoiceData.order.delivery_address_snapshot?.postal_code}
                </p>
              </div>

              <table className="w-full text-left">
                <thead className="border-b border-cream-300 text-forest-800 uppercase">
                  <tr>
                    <th className="py-2">Item</th>
                    <th className="py-2">Qty</th>
                    <th className="py-2 text-right">Price</th>
                    <th className="py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {invoiceData.order.items.map((it) => (
                    <tr key={it.id}>
                      <td className="py-2">{it.item_name}</td>
                      <td className="py-2">{it.quantity}</td>
                      <td className="py-2 text-right">₹{Number(it.unit_price).toFixed(2)}</td>
                      <td className="py-2 text-right font-semibold">₹{Number(it.line_total).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-cream-300 pt-3 space-y-1 text-right">
                <p>Subtotal: <strong>₹{Number(invoiceData.order.subtotal).toFixed(2)}</strong></p>
                {Number(invoiceData.order.discount_amount) > 0 && (
                  <p className="text-emerald-700">Discount: -₹{Number(invoiceData.order.discount_amount).toFixed(2)}</p>
                )}
                <p>Delivery Fee: <strong>₹{Number(invoiceData.order.delivery_fee).toFixed(2)}</strong></p>
                <p>Tax (GST): <strong>₹{Number(invoiceData.order.tax_amount).toFixed(2)}</strong></p>
                <p className="text-base font-bold text-forest-900 pt-1">
                  Total Cash Payable: ₹{Number(invoiceData.order.total_amount).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
