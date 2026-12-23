import { useState } from 'react'
import {
  AlertCircle,
  Bus,
  CheckCircle2,
  MessageCircle,
  Package,
  Ticket,
  Users,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import {
  buildTravellingWhatsAppMessage,
  buildWhatsAppLink,
  generateDemoRef,
} from '../utils/whatsapp'

export default function TravellingPage() {
  const { business, whatsappUrl, notify } = useApp()

  const [form, setForm] = useState({
    customer_name: '',
    phone: '',
    enquiry_category: 'Travel Food Package',
    dietary_preference: 'both',
    travel_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    quantity_or_group_size: '',
    pickup_location: '',
    requirements: '',
  })
  const [formError, setFormError] = useState('')
  const [submittedEnquiry, setSubmittedEnquiry] = useState(null)

  const handleSubmit = (e) => {
    e.preventDefault()
    setFormError('')

    const cleanName = form.customer_name.trim()
    const digitsPhone = form.phone.replace(/[^0-9]/g, '')
    const cleanLocation = form.pickup_location.trim()

    if (cleanName.length < 2) {
      const msg = 'Please enter your full name.'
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
    if (cleanLocation.length < 3) {
      const msg = 'Please enter your pickup or boarding location.'
      setFormError(msg)
      notify(msg, 'error')
      return
    }

    const enquiryRef = generateDemoRef('TRV')
    const message = buildTravellingWhatsAppMessage({
      enquiryRef,
      customerName: cleanName,
      phone: form.phone.trim(),
      enquiryCategory: form.enquiry_category,
      dietaryPreference: form.dietary_preference,
      travelDate: form.travel_date,
      quantityOrGroupSize: form.quantity_or_group_size.trim(),
      pickupLocation: cleanLocation,
      requirements: form.requirements.trim(),
    })
    const waUrl = buildWhatsAppLink(message)

    setSubmittedEnquiry({
      enquiryRef,
      enquiryCategory: form.enquiry_category,
      message,
      waUrl,
    })

    window.open(waUrl, '_blank', 'noopener,noreferrer')
    notify('WhatsApp travel enquiry prepared. Please press Send in WhatsApp!', 'info')
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-12">
      {/* Hero Banner */}
      <div className="grid gap-10 lg:grid-cols-12 items-center">
        <div className="lg:col-span-6 space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest text-gold-700">
            Journey Meals &amp; Group Travel Food
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-forest-900">
            Travelling Food Packages &amp; Meal Passes
          </h1>
          <p className="text-sm sm:text-base text-forest-800/80 leading-relaxed">
            Hygienically packed homestyle Veg and Non-Veg meals prepared by {business.businessName} for individual journeys, group travel orders, and travel meal passes. All pricing and custom schedules are shared directly on WhatsApp (Cash on Delivery).
          </p>

          <div className="grid sm:grid-cols-3 gap-3 pt-2">
            {[
              {
                icon: Package,
                title: 'Travel Food Packages',
                desc: 'Veg & Non-Veg travel meal boxes',
              },
              {
                icon: Users,
                title: 'Group Travel Orders',
                desc: 'Family trips, tours & group journeys',
              },
              {
                icon: Ticket,
                title: 'Travel Meal Passes',
                desc: 'Enquire on WhatsApp for availability',
              },
            ].map((card) => (
              <div key={card.title} className="rounded-2xl border border-cream-300 bg-white p-4 shadow-sm">
                <card.icon className="h-5 w-5 text-gold-600 mb-2" />
                <p className="font-bold text-sm text-forest-900">{card.title}</p>
                <p className="text-xs text-forest-800/70 mt-0.5">{card.desc}</p>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <a
              href={whatsappUrl("Hello Buji's Lunch Box! I would like to enquire about Travelling Food Packages / Travel Meal Passes.")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-600 px-6 py-3 text-sm font-bold text-white transition shadow-sm"
            >
              <MessageCircle className="h-4 w-4" />
              Enquire on WhatsApp
            </a>
          </div>
        </div>

        <div className="lg:col-span-6">
          <img
            src="/images/festival-travel-box.png"
            alt="Buji's Travelling Food Packages"
            className="h-80 w-full rounded-3xl object-cover border-2 border-gold-500/40 shadow-forest"
          />
        </div>
      </div>

      {/* Dedicated Travel Meal Passes & Group Travel Info Section (No Invented Prices/Validity) */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-cream-300 bg-white p-6 sm:p-8 shadow-sm space-y-3">
          <div className="flex items-center gap-2.5">
            <Bus className="h-5 w-5 text-gold-600" />
            <h2 className="font-display text-2xl font-bold text-forest-900">
              Veg &amp; Non-Veg Travel &amp; Group Orders
            </h2>
          </div>
          <p className="text-sm text-forest-800/80 leading-relaxed">
            Order homestyle Vegetarian or Non-Vegetarian travel meal packs for solo journeys, family travel, pilgrimage tours, or corporate travel groups. Pricing, menu selection, and pickup/delivery timing are confirmed directly on WhatsApp.
          </p>
        </div>

        <div className="rounded-3xl border border-gold-400/60 bg-cream-50 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <Ticket className="h-5 w-5 text-gold-700" />
            <h2 className="font-display text-2xl font-bold text-forest-900">
              Travel Meal Passes Enquiry
            </h2>
          </div>
          <p className="text-sm text-forest-800/80 leading-relaxed">
            Planning frequent trips or group travel? Reach out to {business.businessName} on WhatsApp to enquire about travel meal passes, current availability, and pricing tailored to your travel requirements.
          </p>
          <a
            href={whatsappUrl("Hello Buji's Lunch Box! I would like to enquire about Travel Meal Passes.")}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-forest-800 hover:bg-forest-900 px-5 py-2.5 text-xs font-bold text-gold-200 transition"
          >
            <MessageCircle className="h-4 w-4" />
            Enquire About Travel Meal Passes
          </a>
        </div>
      </div>

      {/* WhatsApp Travelling Enquiry Form */}
      {submittedEnquiry ? (
        <div className="rounded-3xl border-2 border-gold-500/70 bg-white p-8 text-center max-w-2xl mx-auto shadow-forest space-y-4">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
          <h2 className="font-display text-2xl font-bold text-forest-900">
            Send Travelling Enquiry on WhatsApp
          </h2>
          <p className="text-sm text-forest-800/80">
            Demo Enquiry Reference: <span className="font-mono font-bold text-forest-900">{submittedEnquiry.enquiryRef}</span> •{' '}
            <strong>{submittedEnquiry.enquiryCategory}</strong>
          </p>
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-left text-xs text-amber-950 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-800" />
            <p className="leading-relaxed">
              Your enquiry is <strong>not received automatically</strong>. Please press <strong>Send</strong> in WhatsApp so {business.businessName} can review your travel request and confirm pricing directly.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <a
              href={submittedEnquiry.waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white transition"
            >
              <MessageCircle className="h-4 w-4" />
              Open &amp; Send in WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setSubmittedEnquiry(null)}
              className="rounded-full bg-forest-800 hover:bg-forest-900 px-6 py-2.5 text-xs font-bold text-gold-200 transition"
            >
              Edit / Submit Another Enquiry
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-3xl border border-cream-300 bg-white p-6 sm:p-10 shadow-sm space-y-6"
        >
          <div className="border-b border-cream-200 pb-4">
            <h2 className="font-display text-2xl font-bold text-forest-900">
              Travel Food, Group Order &amp; Meal Pass Enquiry
            </h2>
            <p className="text-xs text-forest-800/75 mt-1">
              Submit your travel details below to generate a WhatsApp enquiry message (Cash on Delivery only).
            </p>
          </div>

          {formError && (
            <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
              {formError}
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Customer Name *</label>
              <input
                type="text"
                required
                placeholder="Your full name"
                value={form.customer_name}
                onChange={(e) => setForm((prev) => ({ ...prev, customer_name: e.target.value }))}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Phone Number *</label>
              <input
                type="tel"
                required
                placeholder="10-digit mobile number"
                value={form.phone}
                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Enquiry Type *</label>
              <select
                value={form.enquiry_category}
                onChange={(e) => setForm((prev) => ({ ...prev, enquiry_category: e.target.value }))}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              >
                <option value="Travel Food Package">Travel Food Package</option>
                <option value="Group Travel Order">Group Travel Order</option>
                <option value="Travel Meal Pass Enquiry">Travel Meal Pass Enquiry</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Veg / Non-Veg Meals *</label>
              <select
                value={form.dietary_preference}
                onChange={(e) => setForm((prev) => ({ ...prev, dietary_preference: e.target.value }))}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              >
                <option value="veg">Veg Meals Only</option>
                <option value="non_veg">Non-Veg Meals Only</option>
                <option value="both">Both Veg &amp; Non-Veg</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Travel Date</label>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={form.travel_date}
                onChange={(e) => setForm((prev) => ({ ...prev, travel_date: e.target.value }))}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                Travellers / Box Quantity
              </label>
              <input
                type="text"
                placeholder="E.g. 15 boxes or group count"
                value={form.quantity_or_group_size}
                onChange={(e) => setForm((prev) => ({ ...prev, quantity_or_group_size: e.target.value }))}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                Boarding / Delivery Location *
              </label>
              <input
                type="text"
                required
                placeholder="Railway station, bus point, or address"
                value={form.pickup_location}
                onChange={(e) => setForm((prev) => ({ ...prev, pickup_location: e.target.value }))}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                Additional Requirements (Optional)
              </label>
              <input
                type="text"
                placeholder="Timings, meal preferences, or pass enquiry notes"
                value={form.requirements}
                onChange={(e) => setForm((prev) => ({ ...prev, requirements: e.target.value }))}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-gold-500 hover:bg-gold-400 px-8 py-3.5 text-sm font-bold text-forest-950 shadow-gold transition"
          >
            <MessageCircle className="h-4 w-4" />
            Send Travelling Enquiry via WhatsApp
          </button>
        </form>
      )}
    </div>
  )
}
