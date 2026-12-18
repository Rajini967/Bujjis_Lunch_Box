import { useEffect, useState } from 'react'
import { CalendarDays, PauseCircle, PlayCircle, Trash2 } from 'lucide-react'
import { api, getErrorMessage } from '../../api/client'
import ConfirmDialog from '../ConfirmDialog'
import DietaryBadge from '../DietaryBadge'
import StatusBadge from '../StatusBadge'
import { useApp } from '../../context/AppContext'

export default function AdminSubscriptionsPanel() {
  const { notify } = useApp()
  const [plans, setPlans] = useState([])
  const [subs, setSubs] = useState([])
  const [todaySummary, setTodaySummary] = useState({ today_lunch_subscribers: [], today_dinner_subscribers: [], total_active: 0 })
  const [menuItems, setMenuItems] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [dateEdits, setDateEdits] = useState({})
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onConfirm: null })

  const [planForm, setPlanForm] = useState({
    name: '',
    duration_type: 'weekly',
    duration_days: 7,
    meal_type: 'lunch_only',
    dietary_type: 'veg',
    price: '',
    description: '',
  })
  const [menuForm, setMenuForm] = useState({
    day_of_week: 'monday',
    meal_slot: 'lunch',
    dietary_type: 'veg',
    title: '',
    items_description: '',
  })

  const loadAll = async () => {
    const params = new URLSearchParams()
    if (statusFilter) params.set('status', statusFilter)

    const [pRes, sRes, calRes, mRes] = await Promise.all([
      api.get('/api/admin/subscription-plans'),
      api.get(`/api/admin/subscriptions?${params.toString()}`),
      api.get('/api/admin/subscriptions/calendar-summary?days=7'),
      api.get('/api/admin/subscription-menu'),
    ])
    setPlans(pRes.data)
    setSubs(sRes.data)
    const map = {}
    sRes.data.forEach((s) => {
      map[s.id] = { start_date: s.start_date, end_date: s.end_date }
    })
    setDateEdits(map)
    setTodaySummary(calRes.data)
    setMenuItems(mRes.data)
  }

  useEffect(() => {
    loadAll()
  }, [statusFilter])

  const handleCreatePlan = async (e) => {
    e.preventDefault()
    try {
      await api.post('/api/admin/subscription-plans', {
        ...planForm,
        duration_days: Number(planForm.duration_days),
        price: Number(planForm.price),
      })
      setPlanForm({ name: '', duration_type: 'weekly', duration_days: 7, meal_type: 'lunch_only', dietary_type: 'veg', price: '', description: '' })
      notify('Subscription plan created!')
      loadAll()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  const updatePlanPrice = async (plan) => {
    const nextPrice = window.prompt(`Enter new price for "${plan.name}" (current: ₹${plan.price})`, plan.price)
    if (!nextPrice || isNaN(Number(nextPrice))) return
    try {
      await api.put(`/api/admin/subscription-plans/${plan.id}`, { price: Number(nextPrice) })
      notify('Plan price updated!')
      loadAll()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  const togglePlanActive = async (plan) => {
    await api.put(`/api/admin/subscription-plans/${plan.id}`, { is_active: !plan.is_active })
    loadAll()
  }

  const patchSubscription = async (subId, payload, msg) => {
    try {
      await api.patch(`/api/admin/subscriptions/${subId}`, payload)
      notify(msg)
      loadAll()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  const handleAddSubMenu = async (e) => {
    e.preventDefault()
    try {
      await api.post('/api/admin/subscription-menu', menuForm)
      setMenuForm({ day_of_week: 'monday', meal_slot: 'lunch', dietary_type: 'veg', title: '', items_description: '' })
      notify('Subscription menu dish added!')
      loadAll()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  const deleteSubMenu = (entry) => {
    setConfirmState({
      open: true,
      title: 'Remove Subscription Menu Dish',
      message: `Remove "${entry.title}" (${entry.day_of_week} ${entry.meal_slot})?`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }))
        await api.delete(`/api/admin/subscription-menu/${entry.id}`)
        notify('Subscription menu entry removed.', 'info')
        loadAll()
      },
    })
  }

  const lunchList = todaySummary.today_lunch_subscribers || []
  const dinnerList = todaySummary.today_dinner_subscribers || []

  return (
    <div className="space-y-8">
      {/* Today's Lunch & Dinner Subscriber Lists */}
      <div className="grid gap-6 lg:grid-cols-2">
        {[
          { title: `Today's Lunch Subscribers (${lunchList.length})`, items: lunchList },
          { title: `Today's Dinner Subscribers (${dinnerList.length})`, items: dinnerList },
        ].map((box) => (
          <div key={box.title} className="rounded-2xl border border-cream-300 bg-white p-5 shadow-sm space-y-3">
            <h3 className="font-display text-lg font-bold text-forest-900 flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-gold-600" />
              {box.title}
            </h3>
            {box.items.length === 0 ? (
              <p className="text-xs text-forest-700 py-4 text-center">No active subscribers scheduled for this slot today.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {box.items.map((sub) => (
                  <div key={sub.id} className="rounded-xl border border-cream-200 bg-cream-50 p-3 text-xs flex justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <DietaryBadge type={sub.dietary_type} />
                        <span className="font-bold text-forest-900">{sub.customer_name}</span>
                        <span className="text-forest-700">({sub.customer_phone})</span>
                      </div>
                      <p className="text-forest-800/80 mt-0.5">{sub.plan_name}</p>
                      <p className="text-[11px] text-forest-700">
                        {sub.address?.address_line1}, {sub.address?.city}
                      </p>
                    </div>
                    <StatusBadge status={sub.payment_status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Customer Subscriptions */}
      <div className="rounded-2xl border border-cream-300 bg-white p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-xl font-bold text-forest-900">
            Customer Subscriptions ({subs.length})
          </h3>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-full border border-cream-300 bg-cream-50 px-3.5 py-1.5 text-xs font-bold"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending Confirmation</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {subs.length === 0 ? (
          <p className="text-sm text-forest-800/75">No subscriptions found.</p>
        ) : (
          <div className="space-y-3">
            {subs.map((sub) => (
              <div key={sub.id} className="rounded-xl border border-cream-300 bg-cream-50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs font-bold text-gold-700">{sub.subscription_number}</p>
                    <p className="font-bold text-sm text-forest-900">
                      {sub.customer?.full_name} ({sub.customer?.phone}) — {sub.plan?.name}
                    </p>
                    <p className="text-xs text-forest-800/75">
                      Price: ₹{Number(sub.price_paid).toFixed(2)} (COD)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={sub.status} />
                    <StatusBadge status={sub.payment_status} />
                  </div>
                </div>

                {/* Start & End Dates Management */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="font-bold text-forest-800">Start:</label>
                  <input
                    type="date"
                    value={dateEdits[sub.id]?.start_date ?? sub.start_date}
                    onChange={(e) =>
                      setDateEdits((p) => ({ ...p, [sub.id]: { ...p[sub.id], start_date: e.target.value } }))
                    }
                    className="rounded-lg border border-cream-300 bg-white px-2.5 py-1"
                  />
                  <label className="font-bold text-forest-800">End:</label>
                  <input
                    type="date"
                    value={dateEdits[sub.id]?.end_date ?? sub.end_date}
                    onChange={(e) =>
                      setDateEdits((p) => ({ ...p, [sub.id]: { ...p[sub.id], end_date: e.target.value } }))
                    }
                    className="rounded-lg border border-cream-300 bg-white px-2.5 py-1"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patchSubscription(
                        sub.id,
                        {
                          start_date: dateEdits[sub.id]?.start_date,
                          end_date: dateEdits[sub.id]?.end_date,
                        },
                        'Subscription dates updated!'
                      )
                    }
                    className="rounded-full border border-forest-700 bg-white px-3 py-1 font-bold text-forest-900"
                  >
                    Save Dates
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {sub.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() =>
                        patchSubscription(sub.id, { status: 'active' }, 'Subscription confirmed & activated!')
                      }
                      className="rounded-full bg-emerald-700 hover:bg-emerald-800 px-3 py-1 text-[11px] font-bold text-white"
                    >
                      Confirm &amp; Activate
                    </button>
                  )}
                  {sub.payment_status !== 'paid' && sub.payment_status !== 'collected' && (
                    <button
                      type="button"
                      onClick={() =>
                        patchSubscription(sub.id, { payment_status: 'paid' }, 'COD subscription payment marked Paid!')
                      }
                      className="rounded-full bg-gold-500 hover:bg-gold-400 px-3 py-1 text-[11px] font-bold text-forest-950"
                    >
                      Mark Paid
                    </button>
                  )}
                  {(sub.status === 'active' || sub.status === 'paused') && (
                    <button
                      type="button"
                      onClick={() =>
                        patchSubscription(
                          sub.id,
                          { status: sub.status === 'active' ? 'paused' : 'active' },
                          sub.status === 'active' ? 'Subscription paused' : 'Subscription resumed'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-forest-700 px-3 py-1 text-[11px] font-bold text-forest-900"
                    >
                      {sub.status === 'active' ? <PauseCircle className="h-3 w-3" /> : <PlayCircle className="h-3 w-3" />}
                      {sub.status === 'active' ? 'Pause' : 'Resume'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => patchSubscription(sub.id, { status: 'expired' }, 'Marked expired')}
                    className="rounded-full border border-stone-400 px-3 py-1 text-[11px] font-bold text-stone-700"
                  >
                    Mark Expired
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Plans Management */}
      <div className="rounded-2xl border border-cream-300 bg-white p-6 space-y-5 shadow-sm">
        <h3 className="font-display text-xl font-bold text-forest-900">Weekly &amp; Monthly Plans &amp; Pricing</h3>
        <form onSubmit={handleCreatePlan} className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <input
            type="text"
            required
            placeholder="Plan Name"
            value={planForm.name}
            onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs sm:col-span-2"
          />
          <select
            value={planForm.duration_type}
            onChange={(e) =>
              setPlanForm({
                ...planForm,
                duration_type: e.target.value,
                duration_days: e.target.value === 'weekly' ? 7 : 30,
              })
            }
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
          <select
            value={planForm.meal_type}
            onChange={(e) => setPlanForm({ ...planForm, meal_type: e.target.value })}
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
          >
            <option value="lunch_only">Lunch Only</option>
            <option value="dinner_only">Dinner Only</option>
            <option value="lunch_and_dinner">Lunch + Dinner</option>
          </select>
          <input
            type="number"
            required
            min="1"
            placeholder="Price (₹)"
            value={planForm.price}
            onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })}
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
          />
          <button type="submit" className="rounded-full bg-forest-800 px-4 py-2 text-xs font-bold text-gold-200">
            Add Plan
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream-100 uppercase text-forest-800">
              <tr>
                <th className="px-3 py-2.5">Plan</th>
                <th className="px-3 py-2.5">Duration</th>
                <th className="px-3 py-2.5">Meal</th>
                <th className="px-3 py-2.5">Price</th>
                <th className="px-3 py-2.5">Active</th>
                <th className="px-3 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {plans.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2.5 font-bold text-forest-900">{p.name}</td>
                  <td className="px-3 py-2.5 capitalize">{p.duration_type} ({p.duration_days}d)</td>
                  <td className="px-3 py-2.5">{p.meal_type.replace(/_/g, ' ')}</td>
                  <td className="px-3 py-2.5 font-bold">₹{Number(p.price).toFixed(2)}</td>
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => togglePlanActive(p)}
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        p.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      {p.is_active ? 'Active' : 'Hidden'}
                    </button>
                  </td>
                  <td className="px-3 py-2.5">
                    <button type="button" onClick={() => updatePlanPrice(p)} className="font-bold text-forest-800 hover:underline">
                      Edit Price
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Daily Subscription Menu */}
      <div className="rounded-2xl border border-cream-300 bg-white p-6 space-y-4 shadow-sm">
        <h3 className="font-display text-xl font-bold text-forest-900">Daily Subscription Menu</h3>
        <form onSubmit={handleAddSubMenu} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={menuForm.day_of_week}
            onChange={(e) => setMenuForm({ ...menuForm, day_of_week: e.target.value })}
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
          >
            {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((d) => (
              <option key={d} value={d}>{d.toUpperCase()}</option>
            ))}
          </select>
          <select
            value={menuForm.meal_slot}
            onChange={(e) => setMenuForm({ ...menuForm, meal_slot: e.target.value })}
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
          >
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
          </select>
          <select
            value={menuForm.dietary_type}
            onChange={(e) => setMenuForm({ ...menuForm, dietary_type: e.target.value })}
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
          >
            <option value="veg">Veg</option>
            <option value="non_veg">Non-Veg</option>
          </select>
          <input
            type="text"
            required
            placeholder="Meal Title"
            value={menuForm.title}
            onChange={(e) => setMenuForm({ ...menuForm, title: e.target.value })}
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
          />
          <button type="submit" className="rounded-full bg-gold-500 px-4 py-2 text-xs font-bold text-forest-950">
            Add Menu Entry
          </button>
          <input
            type="text"
            required
            placeholder="Full Items Description"
            value={menuForm.items_description}
            onChange={(e) => setMenuForm({ ...menuForm, items_description: e.target.value })}
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs sm:col-span-2 lg:col-span-5"
          />
        </form>

        <div className="grid gap-2 sm:grid-cols-2">
          {menuItems.map((m) => (
            <div key={m.id} className="flex items-start justify-between rounded-xl border border-cream-200 bg-cream-50 p-3 text-xs">
              <div>
                <p className="font-bold capitalize text-forest-900">
                  {m.day_of_week} • {m.meal_slot} ({m.dietary_type}) — {m.title}
                </p>
                <p className="text-forest-800/75 mt-0.5">{m.items_description}</p>
              </div>
              <button type="button" onClick={() => deleteSubMenu(m)} className="text-red-600 p-1">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel="Remove"
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  )
}
