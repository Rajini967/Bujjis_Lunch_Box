import { useState } from 'react'
import {
  Banknote,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import {
  buildContactWhatsAppMessage,
  buildWhatsAppLink,
  parsePhoneEntries,
} from '../utils/whatsapp'

const QUICK_TOPICS = [
  'Daily Lunch Box Order',
  'Weekly / Monthly Subscription',
  'Party / Corporate Catering',
  'General Feedback',
]

export default function ContactPage() {
  const { business, whatsappUrl, notify } = useApp()
  const phones = parsePhoneEntries(business.phone)
  const [form, setForm] = useState({ name: '', phone: '', email: '', subject: '', message: '' })
  const [formError, setFormError] = useState('')
  const [waPreviewUrl, setWaPreviewUrl] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    setFormError('')

    if (form.name.trim().length < 2) {
      const msg = 'Please enter your name.'
      setFormError(msg)
      notify(msg, 'error')
      return
    }
    if (form.phone.replace(/[^0-9]/g, '').length < 10) {
      const msg = 'Please enter a valid 10-digit phone number.'
      setFormError(msg)
      notify(msg, 'error')
      return
    }
    if (form.message.trim().length < 4) {
      const msg = 'Please write your message.'
      setFormError(msg)
      notify(msg, 'error')
      return
    }

    const msg = buildContactWhatsAppMessage({
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      subject: form.subject.trim(),
      message: form.message.trim(),
    })
    const url = buildWhatsAppLink(msg)
    setWaPreviewUrl(url)
    window.open(url, '_blank', 'noopener,noreferrer')
    notify('WhatsApp message prepared. Please press Send in WhatsApp!', 'info')
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-10">
      {/* Page Header */}
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/50 bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-gold-700 shadow-sm">
          <Sparkles className="h-3.5 w-3.5 text-gold-600" />
          We&apos;d Love to Hear From You
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-forest-900 mt-3">
          Contact {business.businessName}
        </h1>
        <p className="text-sm text-forest-800/75 mt-2 leading-relaxed">
          Questions about daily lunch boxes, weekly/monthly tiffin subscriptions, or catering packages? Reach our kitchen directly by phone or WhatsApp.
        </p>
      </div>

      {/* Main Two-Column Balanced Layout */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-stretch">
        {/* Left Column: Kitchen Contact Details + Quick Highlights */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="brand-gradient text-cream-100 rounded-3xl border border-gold-500/35 p-6 sm:p-8 space-y-6 shadow-forest">
            <div className="border-b border-gold-500/20 pb-4">
              <h2 className="font-display text-2xl font-bold text-gold-300">Kitchen &amp; Support Details</h2>
              <p className="text-xs text-cream-200/75 mt-1">
                Direct phone &amp; WhatsApp support for fresh homestyle meals.
              </p>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-800/90 border border-gold-500/30">
                  <Phone className="h-4 w-4 text-gold-400" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gold-200">Phone</p>
                  <div className="flex flex-wrap gap-x-2 gap-y-1">
                    {phones.map((p, idx) => (
                      <span key={p.display}>
                        {idx > 0 ? '• ' : ''}
                        <a
                          href={p.href}
                          className="text-cream-100 font-medium hover:text-gold-300 underline-offset-2 hover:underline transition"
                        >
                          {p.display}
                        </a>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-800/90 border border-gold-500/30">
                  <Mail className="h-4 w-4 text-gold-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-gold-200">Email</p>
                  <p className="text-cream-100 break-all">{business.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-800/90 border border-gold-500/30">
                  <MapPin className="h-4 w-4 text-gold-400" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gold-200">Kitchen Address</p>
                  <p className="text-cream-100/90 leading-relaxed">{business.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-800/90 border border-gold-500/30">
                  <Clock className="h-4 w-4 text-gold-400" />
                </div>
                <div className="w-full">
                  <p className="text-xs font-bold uppercase tracking-wider text-gold-200 mb-1.5">Delivery Timings</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-forest-900/80 border border-gold-500/20 px-3 py-2">
                      <p className="font-bold text-gold-300">Lunch Delivery</p>
                      <p className="text-cream-100 mt-0.5">{business.lunchTimings}</p>
                    </div>
                    <div className="rounded-xl bg-forest-900/60 border border-gold-500/15 px-3 py-2">
                      <p className="font-bold text-cream-200/75">Dinner</p>
                      <p className="text-cream-200/70 mt-0.5">{business.dinnerTimings}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              <a
                href={whatsappUrl()}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-500 px-4 py-3 text-xs sm:text-sm font-bold text-white transition shadow-sm"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                Instant WhatsApp Support
              </a>
              <a
                href={business.phoneHref}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-gold-400/60 bg-forest-900/60 hover:bg-forest-800 px-4 py-3 text-xs sm:text-sm font-bold text-gold-200 transition"
              >
                <Phone className="h-4 w-4 shrink-0" />
                Call Kitchen
              </a>
            </div>
          </div>

          {/* Service Highlights Card — aligns bottom cleanly with the WhatsApp form */}
          <div className="flex-1 rounded-3xl border border-cream-300 bg-white p-6 shadow-sm flex flex-col justify-between space-y-4">
            <h3 className="font-display text-lg font-bold text-forest-900">How Ordering &amp; Support Work</h3>
            <div className="space-y-3 text-xs text-forest-800/85">
              <div className="flex items-start gap-2.5">
                <Banknote className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <p>
                  <strong className="text-forest-900">Cash on Delivery Only:</strong> No online payment required. Pay cash directly when your meal arrives.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <UtensilsCrossed className="h-4 w-4 text-gold-700 shrink-0 mt-0.5" />
                <p>
                  <strong className="text-forest-900">Fresh Daily Kitchen:</strong> Homestyle Veg &amp; Non-Veg meal boxes, tiffin plans, festival &amp; travel packs.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-forest-800 shrink-0 mt-0.5" />
                <p>
                  <strong className="text-forest-900">Direct WhatsApp Confirmation:</strong> Messages open in WhatsApp and reach us once you press Send.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: WhatsApp Contact Form */}
        <div className="lg:col-span-7 flex">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="w-full rounded-3xl border border-cream-300 bg-white p-6 sm:p-8 shadow-sm flex flex-col justify-between space-y-6"
          >
            <div className="space-y-5">
              <div className="border-b border-cream-200 pb-4">
                <h2 className="font-display text-2xl font-bold text-forest-900">Send Us a Message on WhatsApp</h2>
                <p className="text-xs text-forest-800/75 mt-1">
                  Fill in your query below or pick a quick topic — we&apos;ll prefill WhatsApp for you to review and send.
                </p>
              </div>

              {/* Quick Topic Pills */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-forest-800/75 mb-2">Quick Topic (Optional)</p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, subject: topic }))}
                      className={`rounded-full px-3 py-1 text-xs font-semibold border transition ${
                        form.subject === topic
                          ? 'bg-forest-800 text-gold-200 border-forest-800'
                          : 'bg-cream-50 text-forest-800 border-cream-300 hover:border-gold-500'
                      }`}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>

              {formError && (
                <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
                  {formError}
                </div>
              )}

              {waPreviewUrl && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2">
                  <p>
                    WhatsApp message prepared! Please press <strong>Send</strong> inside WhatsApp — this static site does not store contact form messages automatically.
                  </p>
                  <a
                    href={waPreviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-bold text-emerald-800 underline"
                  >
                    Open &amp; Send in WhatsApp
                  </a>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Your Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter your full name"
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-forest-700 focus:ring-2 focus:ring-gold-400/30 transition"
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
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-forest-700 focus:ring-2 focus:ring-gold-400/30 transition"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Email</label>
                  <input
                    type="email"
                    placeholder="you@example.com (optional)"
                    value={form.email}
                    onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-forest-700 focus:ring-2 focus:ring-gold-400/30 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Subject</label>
                  <input
                    type="text"
                    placeholder="Subscription / Corporate / Feedback"
                    value={form.subject}
                    onChange={(e) => setForm((prev) => ({ ...prev, subject: e.target.value }))}
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-forest-700 focus:ring-2 focus:ring-gold-400/30 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Message *</label>
                <textarea
                  rows={5}
                  required
                  placeholder="How can we help you?"
                  value={form.message}
                  onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-forest-700 focus:ring-2 focus:ring-gold-400/30 transition"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-cream-200">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-forest-800 hover:bg-forest-900 px-7 py-3 text-sm font-bold text-gold-200 transition shadow-sm"
              >
                <Send className="h-4 w-4" />
                Send Message via WhatsApp
              </button>
              <span className="text-[11px] text-forest-800/70">
                Opens WhatsApp — press Send to deliver your message.
              </span>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
