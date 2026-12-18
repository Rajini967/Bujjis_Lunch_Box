import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Banknote, Calendar, CheckCircle2, UtensilsCrossed } from 'lucide-react'
import { api, getErrorMessage } from '../api/client'
import AddressSelector from '../components/AddressSelector'
import DietaryBadge from '../components/DietaryBadge'
import { useApp } from '../context/AppContext'

const MEAL_LABELS = {
  lunch_only: 'Lunch Only',
  dinner_only: 'Dinner Only',
  lunch_and_dinner: 'Lunch + Dinner',
}

const DAYS_ORDER = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

export default function SubscriptionsPage() {
  const { user, notify } = useApp()
  const navigate = useNavigate()

  const [plans, setPlans] = useState([])
  const [subMenu, setSubMenu] = useState([])
  const [durationFilter, setDurationFilter] = useState('')
  const [mealFilter, setMealFilter] = useState('')
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [startDate, setStartDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000)
    return tomorrow.toISOString().split('T')[0]
  })
  const [addressId, setAddressId] = useState(null)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submittedSub, setSubmittedSub] = useState(null)

  useEffect(() => {
    const load = async () => {
      const [plansRes, menuRes] = await Promise.all([
        api.get('/api/subscriptions/plans'),
        api.get('/api/subscriptions/menu'),
      ])
      setPlans(plansRes.data)
      setSubMenu(menuRes.data)
    }
    load()
  }, [])

  const filteredPlans = plans.filter((p) => {
    if (durationFilter && p.duration_type !== durationFilter) return false
    if (mealFilter && p.meal_type !== mealFilter) return false
    return true
  })

  const handleSubscribe = async () => {
    if (!user) {
      notify('Please sign in first to submit a subscription request.', 'info')
      navigate('/auth')
      return
    }
    if (!selectedPlan) return
    if (!addressId) {
      notify('Please select or add a delivery address.', 'error')
      return
    }
    setSubmitting(true)
    try {
      const { data } = await api.post('/api/subscriptions', {
        plan_id: selectedPlan.id,
        start_date: startDate,
        address_id: addressId,
        payment_method: 'cod',
        notes,
      })

      setSubmittedSub(data.subscription)
      notify(`Subscription request ${data.subscription.subscription_number} submitted!`)
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-12">
      <div className="text-center max-w-3xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-widest text-gold-700">Weekly &amp; Monthly Tiffin Plans</span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-forest-900 mt-1">
          Homestyle Meal Subscriptions
        </h1>
        <p className="text-sm text-forest-800/75 mt-2">
          Select Weekly or Monthly coverage with Lunch Only, Dinner Only, or Lunch + Dinner. Pay by Cash on Delivery after admin confirmation.
        </p>
      </div>

      {/* Plan Filters */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div className="inline-flex rounded-full border border-cream-300 bg-white p-1">
          {[
            { v: '', l: 'All Durations' },
            { v: 'weekly', l: 'Weekly' },
            { v: 'monthly', l: 'Monthly' },
          ].map((d) => (
            <button
              key={d.l}
              type="button"
              onClick={() => setDurationFilter(d.v)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                durationFilter === d.v ? 'bg-forest-800 text-gold-200' : 'text-forest-800'
              }`}
            >
              {d.l}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-full border border-cream-300 bg-white p-1">
          {[
            { v: '', l: 'All Meals' },
            { v: 'lunch_only', l: 'Lunch Only' },
            { v: 'dinner_only', l: 'Dinner Only' },
            { v: 'lunch_and_dinner', l: 'Lunch + Dinner' },
          ].map((m) => (
            <button
              key={m.l}
              type="button"
              onClick={() => setMealFilter(m.v)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                mealFilter === m.v ? 'bg-forest-800 text-gold-200' : 'text-forest-800'
              }`}
            >
              {m.l}
            </button>
          ))}
        </div>
      </div>

      {/* Plan Cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {filteredPlans.map((plan) => {
          const isSelected = selectedPlan?.id === plan.id
          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 transition ${
                isSelected
                  ? 'border-forest-800 bg-forest-50 ring-2 ring-gold-500 shadow-forest'
                  : 'border-cream-300 bg-white hover:border-gold-400 shadow-sm'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-forest-900 text-gold-300 px-3 py-0.5 text-[11px] font-bold uppercase">
                    {plan.duration_type} ({plan.duration_days} Days)
                  </span>
                  <DietaryBadge type={plan.dietary_type} showLabel />
                </div>
                <p className="mt-3 text-xs font-bold uppercase tracking-wider text-gold-700">
                  {MEAL_LABELS[plan.meal_type] || plan.meal_type}
                </p>
                <h3 className="font-display text-xl font-bold text-forest-900 mt-1">{plan.name}</h3>
                <p className="mt-2 text-sm text-forest-800/75">{plan.description}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-cream-200 flex items-center justify-between">
                <p className="text-2xl font-bold text-forest-900">₹{Number(plan.price).toFixed(0)}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlan(plan)
                    setSubmittedSub(null)
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    isSelected
                      ? 'bg-gold-500 text-forest-950'
                      : 'bg-forest-800 hover:bg-forest-900 text-gold-200'
                  }`}
                >
                  {isSelected ? 'Selected' : 'Choose Plan'}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Confirmation Banner */}
      {submittedSub && (
        <div className="rounded-3xl border-2 border-emerald-500/50 bg-white p-8 text-center max-w-2xl mx-auto shadow-forest space-y-3">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
          <h2 className="font-display text-2xl font-bold text-forest-900">Subscription Request Submitted!</h2>
          <p className="text-sm text-forest-800/80">
            Reference ID: <span className="font-mono font-bold text-forest-900">{submittedSub.subscription_number}</span>
          </p>
          <p className="text-sm text-forest-800/80">
            Status: <strong className="capitalize">{submittedSub.status}</strong> • Payment: <strong>Cash on Delivery ({submittedSub.payment_status})</strong>.
            Our team will confirm your subscription and collect cash according to schedule.
          </p>
          <Link
            to="/account?tab=subscriptions"
            className="inline-block rounded-full bg-forest-800 hover:bg-forest-900 px-6 py-2.5 text-xs font-bold text-gold-200 transition"
          >
            View in My Account
          </Link>
        </div>
      )}

      {/* Selected Plan Checkout Box */}
      {selectedPlan && !submittedSub && (
        <div className="rounded-3xl border-2 border-gold-500/60 bg-white p-6 sm:p-8 shadow-forest space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cream-200 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-gold-700">Selected Subscription</span>
              <h2 className="font-display text-2xl font-bold text-forest-900">{selectedPlan.name}</h2>
              <p className="text-sm text-forest-800/75">
                {MEAL_LABELS[selectedPlan.meal_type]} • {selectedPlan.duration_days} Days • Chef-curated daily menu
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-3xl font-bold text-forest-900">₹{Number(selectedPlan.price).toFixed(2)}</p>
              <p className="text-xs text-forest-700">Cash on Delivery (COD)</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                  <Calendar className="inline h-3.5 w-3.5 mr-1 text-gold-600" />
                  Start Date
                </label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="rounded-xl border border-emerald-400/60 bg-emerald-50 p-3.5 flex items-start gap-3">
                <Banknote className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-forest-900">Cash on Delivery Only</p>
                  <p className="text-[11px] text-forest-800/80 mt-0.5">
                    Submit your request now. Our team will confirm your start schedule and manage cash collection.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                  Delivery / Dietary Note (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="E.g. deliver to reception desk, less spice"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              {user ? (
                <AddressSelector selectedAddressId={addressId} onSelectAddressId={setAddressId} />
              ) : (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                  Please sign in to choose or save your delivery address and submit this subscription request.
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubscribe}
              className="inline-flex items-center gap-2 rounded-full bg-gold-500 hover:bg-gold-400 px-8 py-3.5 text-sm font-bold text-forest-950 shadow-gold transition disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Submitting...' : `Request Subscription (COD ₹${Number(selectedPlan.price).toFixed(2)})`}
            </button>
          </div>
        </div>
      )}

      {/* Admin-Curated Weekly Subscription Menu */}
      <div className="rounded-3xl border border-cream-300 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <UtensilsCrossed className="h-6 w-6 text-gold-600" />
          <div>
            <h2 className="font-display text-2xl font-bold text-forest-900">Chef&apos;s Weekly Subscription Menu</h2>
            <p className="text-xs text-forest-800/75">
              Updated by Buji&apos;s Kitchen — subscribers receive balanced, rotating homemade dishes every lunch &amp; dinner.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {DAYS_ORDER.map((day) => {
            const entries = subMenu.filter((m) => m.day_of_week === day)
            if (entries.length === 0) return null
            return (
              <div key={day} className="rounded-2xl border border-cream-300 bg-cream-50 p-4 space-y-3">
                <h3 className="font-display text-lg font-bold capitalize text-forest-900 border-b border-cream-200 pb-2">
                  {day}
                </h3>
                {entries.map((entry) => (
                  <div key={entry.id} className="text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-gold-700">
                        {entry.meal_slot}
                      </span>
                      <DietaryBadge type={entry.dietary_type} showLabel />
                    </div>
                    <p className="font-bold text-forest-900 mt-0.5">{entry.title}</p>
                    <p className="text-xs text-forest-800/75 mt-0.5">{entry.items_description}</p>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
