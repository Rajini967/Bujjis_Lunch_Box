import { useState } from 'react'
import { AlertCircle, Building2, CheckCircle2, MessageCircle, PartyPopper, Sparkles, Users } from 'lucide-react'
import { useApp } from '../context/AppContext'
import {
  buildCateringWhatsAppMessage,
  buildWhatsAppLink,
  generateDemoRef,
} from '../utils/whatsapp'

export default function CateringPage() {
  const { business, notify } = useApp()
  const [form, setForm] = useState({
    customer_name: '',
    phone: '',
    email: '',
    event_type: 'Family Party / Birthday',
    group_size_category: 'small',
    event_date: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    guest_count: 35,
    dietary_preference: 'both',
    delivery_location: '',
    additional_requirements: '',
  })
  const [formError, setFormError] = useState('')
  const [submittedEnquiry, setSubmittedEnquiry] = useState(null)

  const handleSubmit = (e) => {
    e.preventDefault()
    setFormError('')

    const cleanName = form.customer_name.trim()
    const digitsPhone = form.phone.replace(/[^0-9]/g, '')
    const cleanLocation = form.delivery_location.trim()
    const guestCount = Number(form.guest_count)

    if (cleanName.length < 2) {
      const msg = 'Please enter customer / contact name.'
      setFormError(msg)
      notify(msg, 'error')
      return
    }
    if (digitsPhone.length < 10) {
      const msg = 'Please enter a valid 10-digit phone number.'
      setFormError(msg)
      notify(msg, 'error')
      return
    }
    if (!form.event_type.trim() || !form.event_date) {
      const msg = 'Please enter event type and event date.'
      setFormError(msg)
      notify(msg, 'error')
      return
    }
    if (!Number.isFinite(guestCount) || guestCount < 10) {
      const msg = 'Guest count must be at least 10 guests.'
      setFormError(msg)
      notify(msg, 'error')
      return
    }
    if (cleanLocation.length < 3) {
      const msg = 'Please enter the event / delivery location.'
      setFormError(msg)
      notify(msg, 'error')
      return
    }

    const enquiryRef = generateDemoRef('CAT')
    const message = buildCateringWhatsAppMessage({
      enquiryRef,
      customerName: cleanName,
      phone: form.phone.trim(),
      email: form.email.trim(),
      eventType: form.event_type.trim(),
      groupSizeCategory: form.group_size_category,
      eventDate: form.event_date,
      guestCount,
      dietaryPreference: form.dietary_preference,
      deliveryLocation: cleanLocation,
      additionalRequirements: form.additional_requirements.trim(),
    })
    const waUrl = buildWhatsAppLink(message)

    setSubmittedEnquiry({
      enquiryRef,
      guestCount,
      eventDate: form.event_date,
      message,
      waUrl,
    })

    window.open(waUrl, '_blank', 'noopener,noreferrer')
    notify('WhatsApp catering enquiry prepared. Please press Send in WhatsApp!', 'info')
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-12">
      <div className="grid gap-10 lg:grid-cols-12 items-center">
        <div className="lg:col-span-6 space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest text-gold-700">Small &amp; Large Group Catering</span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-forest-900">
            Party, Corporate &amp; Festive Catering
          </h1>
          <p className="text-sm sm:text-base text-forest-800/80 leading-relaxed">
            From small family gatherings and housewarmings to corporate office events, celebrations, and festival feasts, Buji&apos;s Lunch Box provides homestyle Veg and Non-Veg catering prepared fresh to order.
          </p>

          <div className="grid sm:grid-cols-3 gap-3 pt-2">
            {[
              { icon: PartyPopper, title: 'Small Gatherings', desc: 'Family & Party Orders' },
              { icon: Building2, title: 'Corporate Events', desc: 'Office & Team Meals' },
              { icon: Users, title: 'Large Group Events', desc: 'Functions & Celebrations' },
            ].map((card) => (
              <div key={card.title} className="rounded-2xl border border-cream-300 bg-white p-4 shadow-sm">
                <card.icon className="h-5 w-5 text-gold-600 mb-2" />
                <p className="font-bold text-sm text-forest-900">{card.title}</p>
                <p className="text-xs text-forest-800/70">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6">
          <img
            src="/images/catering-spread.png"
            alt="Buji's Catering Buffet Spread"
            className="h-80 w-full rounded-3xl object-cover border-2 border-gold-500/40 shadow-forest"
          />
        </div>
      </div>

      {submittedEnquiry ? (
        <div className="rounded-3xl border-2 border-gold-500/70 bg-white p-8 text-center max-w-2xl mx-auto shadow-forest space-y-4">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
          <h2 className="font-display text-2xl font-bold text-forest-900">Send Catering Enquiry on WhatsApp</h2>
          <p className="text-sm text-forest-800/80">
            Demo Reference: <span className="font-mono font-bold text-forest-900">{submittedEnquiry.enquiryRef}</span> •{' '}
            <strong>{submittedEnquiry.guestCount} guests</strong> on <strong>{submittedEnquiry.eventDate}</strong>
          </p>
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-left text-xs text-amber-950 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-800" />
            <p className="leading-relaxed">
              Your catering enquiry is <strong>not received automatically</strong>. Please press <strong>Send</strong> in WhatsApp so {business.businessName} can prepare and share your quotation.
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
              Edit / Submit Another Inquiry
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-3xl border border-cream-300 bg-white p-6 sm:p-10 shadow-sm space-y-6"
        >
          <div className="flex items-center gap-2 border-b border-cream-200 pb-4">
            <Sparkles className="h-5 w-5 text-gold-600" />
            <h2 className="font-display text-2xl font-bold text-forest-900">Request a Catering Quotation</h2>
          </div>

          {formError && (
            <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
              {formError}
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Customer / Contact Name *</label>
              <input
                type="text"
                required
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Phone Number *</label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Email (Optional)</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Event Type *</label>
              <input
                type="text"
                required
                placeholder="Birthday, Corporate Lunch, Wedding, Pooja..."
                value={form.event_type}
                onChange={(e) => setForm({ ...form, event_type: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Group Category *</label>
              <select
                value={form.group_size_category}
                onChange={(e) => setForm({ ...form, group_size_category: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              >
                <option value="small">Small Group Party</option>
                <option value="large">Large Group / Celebration</option>
                <option value="corporate">Corporate / Office Event</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Event Date *</label>
              <input
                type="date"
                required
                min={new Date().toISOString().split('T')[0]}
                value={form.event_date}
                onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Number of Guests (min 10) *</label>
              <input
                type="number"
                min={10}
                max={10000}
                required
                value={form.guest_count}
                onChange={(e) => setForm({ ...form, guest_count: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Veg / Non-Veg Preference *</label>
              <select
                value={form.dietary_preference}
                onChange={(e) => setForm({ ...form, dietary_preference: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              >
                <option value="veg">Pure Veg Only</option>
                <option value="non_veg">Non-Veg Only</option>
                <option value="both">Both Veg &amp; Non-Veg</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Event / Delivery Location *</label>
              <input
                type="text"
                required
                placeholder="Venue / Office address"
                value={form.delivery_location}
                onChange={(e) => setForm({ ...form, delivery_location: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
              Food &amp; Additional Requirements (Menu preferences, serving staff, boxes vs buffet)
            </label>
            <textarea
              rows={3}
              placeholder="E.g., Need individually packed corporate boxes or buffet setup with chafing dishes..."
              value={form.additional_requirements}
              onChange={(e) => setForm({ ...form, additional_requirements: e.target.value })}
              className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-gold-500 hover:bg-gold-400 px-8 py-3.5 text-sm font-bold text-forest-950 shadow-gold transition"
          >
            <MessageCircle className="h-4 w-4" />
            Send Catering Enquiry via WhatsApp
          </button>
        </form>
      )}
    </div>
  )
}
