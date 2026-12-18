import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CalendarDays, CreditCard, LogOut, MapPin, Package, PartyPopper, Trash2, User } from 'lucide-react'
import { api, getErrorMessage } from '../api/client'
import StatusBadge from '../components/StatusBadge'
import { useApp } from '../context/AppContext'

export default function AccountPage() {
  const { user, setUser, authLoading, logoutCustomer, notify } = useApp()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const [tab, setTab] = useState(searchParams.get('tab') || 'orders')
  const [profile, setProfile] = useState({ full_name: user?.full_name || '', phone: user?.phone || '' })
  const [addresses, setAddresses] = useState([])
  const [orders, setOrders] = useState([])
  const [subscriptions, setSubscriptions] = useState([])
  const [payments, setPayments] = useState([])
  const [catering, setCatering] = useState([])

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      navigate('/auth')
      return
    }
    setProfile({ full_name: user.full_name, phone: user.phone })
    const loadAll = async () => {
      try {
        const [addrRes, ordRes, subRes, payRes, catRes] = await Promise.all([
          api.get('/api/auth/addresses'),
          api.get('/api/orders/my'),
          api.get('/api/subscriptions/my'),
          api.get('/api/payments/my'),
          api.get('/api/catering/my'),
        ])
        setAddresses(addrRes.data)
        setOrders(ordRes.data)
        setSubscriptions(subRes.data)
        setPayments(payRes.data)
        setCatering(catRes.data)
      } catch {
        // ignore
      }
    }
    loadAll()
  }, [user, authLoading, navigate])

  if (authLoading || !user) return null

  const handleProfileSave = async (e) => {
    e.preventDefault()
    try {
      const { data } = await api.put('/api/auth/me', profile)
      setUser(data)
      notify('Profile updated!')
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  const handleDeleteAddress = async (id) => {
    try {
      await api.delete(`/api/auth/addresses/${id}`)
      setAddresses((prev) => prev.filter((a) => a.id !== id))
      notify('Address removed.', 'info')
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  const TABS = [
    { id: 'orders', label: 'Orders & Tracking', icon: Package },
    { id: 'subscriptions', label: 'Subscriptions', icon: CalendarDays },
    { id: 'catering', label: 'Catering Quotes', icon: PartyPopper },
    { id: 'payments', label: 'Payment History', icon: CreditCard },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'profile', label: 'Profile', icon: User },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest-900">Welcome, {user.full_name}</h1>
          <p className="text-sm text-forest-800/75">{user.email} • {user.phone}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            logoutCustomer()
            navigate('/')
          }}
          className="inline-flex items-center gap-2 rounded-full border border-red-300 bg-red-50 px-4 py-2 text-xs font-bold text-red-800 hover:bg-red-100 transition self-start"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border transition ${
              tab === t.id
                ? 'bg-forest-800 text-gold-200 border-forest-800'
                : 'bg-white text-forest-800 border-cream-300 hover:border-gold-400'
            }`}
          >
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-cream-300 bg-white p-8 text-center text-sm text-forest-800/75">
              No daily orders placed yet.
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="rounded-2xl border border-cream-300 bg-white p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 pb-3">
                  <div>
                    <p className="font-mono text-sm font-bold text-forest-900">{order.order_number}</p>
                    <p className="text-xs text-forest-800/70">
                      {new Date(order.created_at).toLocaleString()} • Slot: {order.meal_slot.toUpperCase()}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={order.order_status} />
                    <StatusBadge status={order.payment_status} />
                    <span className="text-base font-bold text-forest-900">₹{Number(order.total_amount).toFixed(2)}</span>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold uppercase text-forest-800 mb-1.5">Items</p>
                    <ul className="space-y-1 text-sm">
                      {order.items.map((it) => (
                        <li key={it.id} className="flex justify-between">
                          <span>{it.item_name} &times; {it.quantity}</span>
                          <span className="font-medium">₹{Number(it.line_total).toFixed(2)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase text-forest-800 mb-1.5">Delivery Tracking</p>
                    {order.tracking_events.length === 0 ? (
                      <p className="text-xs text-forest-800/70">Awaiting payment or confirmation.</p>
                    ) : (
                      <ul className="space-y-1.5 text-xs">
                        {order.tracking_events.map((ev) => (
                          <li key={ev.id} className="flex items-start gap-2">
                            <StatusBadge status={ev.status} />
                            <span className="text-forest-800/80">{ev.notes}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Subscriptions Tab */}
      {tab === 'subscriptions' && (
        <div className="space-y-4">
          {subscriptions.length === 0 ? (
            <div className="rounded-2xl border border-cream-300 bg-white p-8 text-center text-sm text-forest-800/75">
              You have no subscriptions yet.
            </div>
          ) : (
            subscriptions.map((sub) => (
              <div key={sub.id} className="rounded-2xl border border-cream-300 bg-white p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 pb-3">
                  <div>
                    <p className="font-mono text-xs font-bold text-gold-700">{sub.subscription_number}</p>
                    <h3 className="font-display text-lg font-bold text-forest-900">{sub.plan?.name}</h3>
                    <p className="text-xs text-forest-800/70">
                      Valid: {sub.start_date} to {sub.end_date} ({sub.plan?.duration_days} days)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={sub.status} />
                    <StatusBadge status={sub.payment_status} />
                    <span className="text-base font-bold text-forest-900">₹{Number(sub.price_paid).toFixed(2)}</span>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase text-forest-800 mb-1.5">Recent Delivery Tracking</p>
                  {sub.tracking_events.length === 0 ? (
                    <p className="text-xs text-forest-800/70">Scheduled to begin on {sub.start_date}.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {sub.tracking_events.map((ev) => (
                        <div key={ev.id} className="flex items-center gap-2 text-xs">
                          <span className="font-mono text-forest-700">{ev.delivery_date} ({ev.meal_slot})</span>
                          <StatusBadge status={ev.status} />
                          <span className="text-forest-800/75">{ev.notes}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Catering Tab */}
      {tab === 'catering' && (
        <div className="space-y-4">
          {catering.length === 0 ? (
            <div className="rounded-2xl border border-cream-300 bg-white p-8 text-center text-sm text-forest-800/75">
              No catering requests submitted yet.
            </div>
          ) : (
            catering.map((cat) => (
              <div key={cat.id} className="rounded-2xl border border-cream-300 bg-white p-5 shadow-sm flex flex-wrap justify-between gap-4">
                <div>
                  <p className="font-mono text-xs font-bold text-gold-700">{cat.request_number}</p>
                  <h3 className="font-display text-lg font-bold text-forest-900">{cat.event_type}</h3>
                  <p className="text-xs text-forest-800/75">
                    Date: {cat.event_date} • {cat.guest_count} Guests ({cat.dietary_preference}) • {cat.delivery_location}
                  </p>
                  {cat.quotation_notes && (
                    <p className="mt-2 text-xs bg-cream-100 rounded-lg p-2.5 text-forest-900">
                      <strong>Admin Quote Note:</strong> {cat.quotation_notes}
                    </p>
                  )}
                </div>
                <div className="text-right space-y-1">
                  <StatusBadge status={cat.status} />
                  {cat.quoted_amount && (
                    <p className="text-lg font-bold text-forest-900">Quote: ₹{Number(cat.quoted_amount).toFixed(2)}</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Payments Tab */}
      {tab === 'payments' && (
        <div className="overflow-x-auto rounded-2xl border border-cream-300 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-100 text-xs uppercase text-forest-800">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Collected Date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 text-xs">{new Date(p.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3 uppercase text-xs font-bold">{p.payment_method}</td>
                  <td className="px-4 py-3 text-xs">
                    {p.collected_at ? new Date(p.collected_at).toLocaleString() : 'Awaiting Cash Collection'}
                  </td>
                  <td className="px-4 py-3 font-bold">₹{Number(p.amount).toFixed(2)}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Addresses Tab */}
      {tab === 'addresses' && (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div key={addr.id} className="rounded-2xl border border-cream-300 bg-white p-5 flex justify-between gap-3">
              <div>
                <p className="font-bold text-forest-900">{addr.label} {addr.is_default && <span className="text-xs text-gold-700">(Default)</span>}</p>
                <p className="text-sm text-forest-800">{addr.recipient_name} • {addr.phone}</p>
                <p className="text-xs text-forest-800/75 mt-1">
                  {addr.address_line1}, {addr.city}, {addr.state} - {addr.postal_code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteAddress(addr.id)}
                className="text-red-600 hover:bg-red-50 p-2 rounded-lg self-start"
                aria-label="Delete address"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Profile Tab */}
      {tab === 'profile' && (
        <form onSubmit={handleProfileSave} className="max-w-lg rounded-2xl border border-cream-300 bg-white p-6 space-y-4 shadow-sm">
          <h2 className="font-display text-xl font-bold text-forest-900">Edit Profile</h2>
          <div>
            <label className="block text-xs font-bold uppercase text-forest-800 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-forest-800 mb-1">Phone Number</label>
            <input
              type="tel"
              required
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-forest-800 hover:bg-forest-900 px-6 py-2.5 text-xs font-bold text-gold-200 transition"
          >
            Save Changes
          </button>
        </form>
      )}
    </div>
  )
}
