import { useState } from 'react'
import { Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react'
import { api, getErrorMessage } from '../api/client'
import { useApp } from '../context/AppContext'

export default function ContactPage() {
  const { settings, whatsappUrl, notify } = useApp()
  const [form, setForm] = useState({ name: '', phone: '', email: '', subject: '', message: '' })
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSending(true)
    try {
      await api.post('/api/public/contact', form)
      setSent(true)
      setForm({ name: '', phone: '', email: '', subject: '', message: '' })
      notify('Message sent! We will get back to you shortly.')
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-widest text-gold-700">We&apos;d Love to Hear From You</span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-forest-900 mt-1">Contact Buji&apos;s Lunch Box</h1>
        <p className="text-sm text-forest-800/75 mt-2">
          Questions about daily orders, custom corporate tiffins, or catering packages? Reach us directly or send a quick message.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <div className="brand-gradient text-cream-100 rounded-3xl p-6 sm:p-8 space-y-5 shadow-forest">
            <h2 className="font-display text-2xl font-bold text-gold-300">Kitchen &amp; Support Details</h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-gold-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-gold-200">Phone</p>
                  <p className="text-cream-200/85">{settings.phone || '+91 98765 43210'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-gold-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-gold-200">Email</p>
                  <p className="text-cream-200/85">{settings.email || 'hello@bujislunchbox.com'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-gold-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-gold-200">Kitchen Address</p>
                  <p className="text-cream-200/85">{settings.address || 'Plot 42, Jubilee Hills, Hyderabad'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-gold-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-gold-200">Delivery Timings</p>
                  <p className="text-cream-200/85">{settings.service_hours || 'Mon – Sun: Lunch & Dinner'}</p>
                </div>
              </div>
            </div>

            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-500 py-3 text-sm font-bold text-white transition"
            >
              <MessageCircle className="h-4 w-4" />
              Instant WhatsApp Support
            </a>
          </div>

          <div className="overflow-hidden rounded-3xl border border-cream-300 bg-white shadow-sm h-64">
            <iframe
              title="Buji's Lunch Box Location"
              src={settings.map_embed_url || 'https://www.google.com/maps?q=Hyderabad&output=embed'}
              className="h-full w-full border-0"
              loading="lazy"
            />
          </div>
        </div>

        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="rounded-3xl border border-cream-300 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <h2 className="font-display text-2xl font-bold text-forest-900">Send Us a Message</h2>

            {sent && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
                Thank you for reaching out! Our team has received your inquiry.
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Your Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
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
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Subject</label>
                <input
                  type="text"
                  placeholder="Subscription / Corporate / Feedback"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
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
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-full bg-forest-800 hover:bg-forest-900 px-7 py-3 text-sm font-bold text-gold-200 transition disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {sending ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
