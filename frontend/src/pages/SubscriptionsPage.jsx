import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertCircle, Banknote, Calendar, CheckCircle2, MessageCircle, UtensilsCrossed } from 'lucide-react'
import DietaryBadge from '../components/DietaryBadge'
import { useApp } from '../context/AppContext'
import { BASIC_MEAL_ITEMS, SUBSCRIPTION_PLANS } from '../data/foodItems'
import {
  buildSubscriptionWhatsAppMessage,
  buildWhatsAppLink,
  generateDemoRef,
} from '../utils/whatsapp'

export default function SubscriptionsPage() {
  const { business, whatsappUrl, notify } = useApp()
  const [searchParams] = useSearchParams()

  const [durationFilter, setDurationFilter] = useState('')
  const [selectedPlan, setSelectedPlan] = useState(() => {
    const planId = Number(searchParams.get('plan'))
    return SUBSCRIPTION_PLANS.find((p) => p.id === planId) || null
  })
  const [startDate, setStartDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000)
    return tomorrow.toISOString().split('T')[0]
  })
  const [customerName, setCustomerName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState('')
  const [submittedEnquiry, setSubmittedEnquiry] = useState(null)

  useEffect(() => {
    const planId = Number(searchParams.get('plan'))
    if (planId) {
      const found = SUBSCRIPTION_PLANS.find((p) => p.id === planId)
      if (found) setSelectedPlan(found)
    }
  }, [searchParams])

  const filteredPlans = SUBSCRIPTION_PLANS.filter((p) => {
    if (durationFilter && p.duration_type !== durationFilter) return false
    return true
  })

  const handleSelectPlan = (plan) => {
    setSelectedPlan(plan)
    setSubmittedEnquiry(null)
    setFormError('')
    setTimeout(() => {
      document.getElementById('subscription-enquiry-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 50)
  }

  const handleSubscribe = (e) => {
    e.preventDefault()
    setFormError('')
    if (!selectedPlan) return

    const cleanName = customerName.trim()
    const digitsPhone = phone.replace(/[^0-9]/g, '')
    const cleanAddress = address.trim()

    if (cleanName.length < 2) {
      const msg = 'Please enter your full name (at least 2 characters).'
      setFormError(msg)
      notify(msg, 'error')
      return
    }
    if (digitsPhone.length < 10) {
      const msg = 'Please enter a valid 10-digit mobile number.'
      setFormError(msg)
      notify(msg, 'error')
      return
    }
    if (cleanAddress.length < 5) {
      const msg = 'Please enter your complete delivery address.'
      setFormError(msg)
      notify(msg, 'error')
      return
    }

    const enquiryRef = generateDemoRef('SUB')
    const message = buildSubscriptionWhatsAppMessage({
      enquiryRef,
      plan: selectedPlan,
      startDate,
      customerName: cleanName,
      phone: phone.trim(),
      address: cleanAddress,
      notes: notes.trim(),
    })
    const waUrl = buildWhatsAppLink(message)

    setSubmittedEnquiry({
      enquiryRef,
      planName: selectedPlan.name,
      dietLabel: selectedPlan.dietLabel,
      price: selectedPlan.price,
      startDate,
      message,
      waUrl,
    })

    window.open(waUrl, '_blank', 'noopener,noreferrer')
    notify('WhatsApp subscription enquiry prepared. Please press Send in WhatsApp!', 'info')
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-12">
      <div className="text-center max-w-3xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-widest text-gold-700">Weekly &amp; Monthly Tiffin Plans</span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-forest-900 mt-1">
          Lunch Box Subscriptions
        </h1>
        <p className="text-sm text-forest-800/75 mt-2">
          Lunch delivery between {business.lunchTimings} • Dinner: {business.dinnerTimings}. Monthly subscribers do not select individual food items — the daily menu may vary and is decided by {business.businessName}.
        </p>
      </div>

      {/* Plan Filters */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div className="inline-flex rounded-full border border-cream-300 bg-white p-1">
          {[
            { v: '', l: 'All Plans (4)' },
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

        <span className="rounded-full border border-cream-300 bg-white px-4 py-2 text-xs font-bold text-forest-900">
          Lunch Delivery: {business.lunchTimings} • Cash on Delivery
        </span>
      </div>

      {/* 4 Confirmed Subscription Cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {filteredPlans.map((plan) => {
          const isSelected = selectedPlan?.id === plan.id
          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 transition ${
                isSelected
                  ? 'border-2 border-forest-800 bg-forest-50 shadow-forest'
                  : 'border-cream-300 bg-white shadow-sm hover:border-gold-500'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-forest-100 text-forest-900 px-3 py-0.5 text-[11px] font-bold uppercase">
                    {plan.duration_type} • {plan.duration_days}d
                  </span>
                  <DietaryBadge type={plan.dietary_type} showLabel />
                </div>
                <h3 className="font-display text-xl font-bold text-forest-900 mt-3">{plan.name}</h3>
                <p className="mt-2 text-xs text-forest-800/75 leading-relaxed">{plan.description}</p>
                <div className="mt-3 pt-3 border-t border-cream-200">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gold-700 mb-1">
                    Basic Meal Items
                  </p>
                  <p className="text-xs text-forest-800/85">
                    {plan.basicItems.join(' • ')}
                  </p>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-cream-200 flex items-center justify-between gap-2">
                <p className="text-2xl font-bold text-forest-900">₹{Number(plan.price).toLocaleString('en-IN')}</p>
                <button
                  type="button"
                  onClick={() => handleSelectPlan(plan)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    isSelected
                      ? 'bg-gold-500 text-forest-950'
                      : 'bg-forest-800 hover:bg-forest-900 text-gold-200'
                  }`}
                >
                  {isSelected ? 'Selected' : 'Subscribe Now'}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* WhatsApp Handoff Banner */}
      {submittedEnquiry && (
        <div className="rounded-3xl border-2 border-gold-500/70 bg-white p-8 text-center max-w-2xl mx-auto shadow-forest space-y-4">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
          <h2 className="font-display text-2xl font-bold text-forest-900">
            Send Your Subscription Enquiry on WhatsApp
          </h2>
          <p className="text-sm text-forest-800/80">
            Demo Enquiry Reference: <span className="font-mono font-bold text-forest-900">{submittedEnquiry.enquiryRef}</span> • {submittedEnquiry.planName} ({submittedEnquiry.dietLabel}) — ₹{Number(submittedEnquiry.price).toLocaleString('en-IN')}
          </p>
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-left text-xs text-amber-950 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-800" />
            <p className="leading-relaxed">
              Please manually press <strong>Send</strong> inside WhatsApp. Your subscription is <strong>not automatically activated</strong> and becomes active only after direct confirmation from {business.businessName}.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <a
              href={submittedEnquiry.waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white transition"
            >
              <MessageCircle className="h-4 w-4" />
              Open &amp; Send Enquiry in WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setSubmittedEnquiry(null)}
              className="rounded-full border border-forest-700 px-6 py-2.5 text-xs font-bold text-forest-900 hover:bg-forest-50 transition"
            >
              Modify / Choose Another Plan
            </button>
          </div>
        </div>
      )}

      {/* Selected Plan Enquiry Box */}
      {selectedPlan && !submittedEnquiry && (
        <form
          id="subscription-enquiry-form"
          onSubmit={handleSubscribe}
          noValidate
          className="rounded-3xl border-2 border-gold-500/60 bg-white p-6 sm:p-8 shadow-forest space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cream-200 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-gold-700">Selected Subscription</span>
              <h2 className="font-display text-2xl font-bold text-forest-900">{selectedPlan.name}</h2>
              <p className="text-sm text-forest-800/75">
                {selectedPlan.dietLabel} • Lunch Only ({business.lunchTimings}) • {selectedPlan.duration_days} Days
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-3xl font-bold text-forest-900">₹{Number(selectedPlan.price).toLocaleString('en-IN')}</p>
              <p className="text-xs text-forest-700">Cash on Delivery (COD Only)</p>
            </div>
          </div>

          {formError && (
            <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
              {formError}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                  <Calendar className="inline h-3.5 w-3.5 mr-1 text-gold-600" />
                  Preferred Start Date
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
                  <p className="text-xs font-bold text-forest-900">Cash on Delivery Upon Confirmation</p>
                  <p className="text-[11px] text-forest-800/80 mt-0.5">
                    Send your enquiry on WhatsApp. Your subscription becomes active only after direct confirmation by {business.businessName}.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                  Delivery / Additional Note (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="E.g. deliver to office reception"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Your full name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                  Delivery Address *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="House / Flat No., Street, Area, City, PIN"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-gold-500 hover:bg-gold-400 px-8 py-3.5 text-sm font-bold text-forest-950 shadow-gold transition"
            >
              <MessageCircle className="h-4 w-4" />
              Send Subscription Enquiry via WhatsApp (₹{Number(selectedPlan.price).toLocaleString('en-IN')})
            </button>
          </div>
        </form>
      )}

      {/* Basic Meal Items & Menu Policy */}
      <div className="rounded-3xl border border-cream-300 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-cream-200 pb-4">
          <div className="flex items-start gap-3">
            <UtensilsCrossed className="h-7 w-7 text-gold-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-2xl font-bold text-forest-900">
                What&apos;s Included &amp; Daily Menu Policy
              </h2>
              <p className="text-sm text-forest-800/75 mt-1">
                Monthly subscribers do not select individual food items — the daily menu may vary and is decided by {business.businessName}.
              </p>
            </div>
          </div>
          <a
            href={whatsappUrl("Hello Buji's Lunch Box! Please share details of your Weekly / Monthly subscription menu.")}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white transition self-start md:self-auto"
          >
            <MessageCircle className="h-4 w-4" />
            Ask Menu on WhatsApp
          </a>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display text-lg font-bold text-forest-900">Veg Meals</h3>
              <DietaryBadge type="veg" showLabel />
            </div>
            <ul className="space-y-1 text-sm text-forest-900/85">
              {BASIC_MEAL_ITEMS.veg.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display text-lg font-bold text-forest-900">Non-Veg Meals</h3>
              <DietaryBadge type="non_veg" showLabel />
            </div>
            <ul className="space-y-1 text-sm text-forest-900/85">
              {BASIC_MEAL_ITEMS.non_veg.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
