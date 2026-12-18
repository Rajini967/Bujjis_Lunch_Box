import { useEffect, useState } from 'react'
import { Building2, CheckCircle2, PartyPopper, Sparkles, Users } from 'lucide-react'
import { api, getErrorMessage } from '../api/client'
import { useApp } from '../context/AppContext'

export default function CateringPage() {
  const { user, notify } = useApp()
  const [form, setForm] = useState({
    customer_name: user?.full_name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    event_type: 'Family Party / Birthday',
    group_size_category: 'small',
    event_date: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    guest_count: 35,
    dietary_preference: 'both',
    delivery_location: '',
    additional_requirements: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submittedRequest, setSubmittedRequest] = useState(null)

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customer_name: prev.customer_name || user.full_name || '',
        phone: prev.phone || user.phone || '',
        email: prev.email || user.email || '',
      }))
    }
  }, [user])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const { data } = await api.post('/api/catering/requests', {
        ...form,
        guest_count: Number(form.guest_count),
      })
      setSubmittedRequest(data)
      notify(`Catering request ${data.request_number} submitted!`)
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setSubmitting(false)
    }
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
            From intimate housewarmings (15–50 guests) to corporate townhalls, weddings, and festival feasts (100–1000+ guests), Buji&apos;s Lunch Box delivers hygienic, customizable homestyle menus with transparent quotations before confirmation.
          </p>

          <div className="grid sm:grid-cols-3 gap-3 pt-2">
            {[
              { icon: PartyPopper, title: 'Small Gatherings', desc: '15–80 Guests' },
              { icon: Building2, title: 'Corporate Events', desc: 'Office & Team Meals' },
              { icon: Users, title: 'Grand Functions', desc: '100–1000+ Guests' },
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

      {submittedRequest ? (
        <div className="rounded-3xl border-2 border-emerald-500/50 bg-white p-8 text-center max-w-2xl mx-auto shadow-forest space-y-4">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
          <h2 className="font-display text-2xl font-bold text-forest-900">Catering Request Received!</h2>
          <p className="text-sm text-forest-800/80">
            Reference Number: <span className="font-mono font-bold text-forest-900">{submittedRequest.request_number}</span>
          </p>
          <p className="text-sm text-forest-800/80">
            Our catering coordinator will review your requirements for <strong>{submittedRequest.guest_count} guests</strong> on <strong>{submittedRequest.event_date}</strong> and prepare a customized quotation before confirming your booking.
          </p>
          <button
            type="button"
            onClick={() => setSubmittedRequest(null)}
            className="rounded-full bg-forest-800 hover:bg-forest-900 px-6 py-2.5 text-xs font-bold text-gold-200 transition"
          >
            Submit Another Catering Inquiry
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-cream-300 bg-white p-6 sm:p-10 shadow-sm space-y-6"
        >
          <div className="flex items-center gap-2 border-b border-cream-200 pb-4">
            <Sparkles className="h-5 w-5 text-gold-600" />
            <h2 className="font-display text-2xl font-bold text-forest-900">Request a Catering Quotation</h2>
          </div>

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
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">Delivery Location *</label>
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
              Additional Requirements (Menu preferences, serving staff, boxes vs buffet)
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
            disabled={submitting}
            className="rounded-full bg-gold-500 hover:bg-gold-400 px-8 py-3.5 text-sm font-bold text-forest-950 shadow-gold transition disabled:opacity-60"
          >
            {submitting ? 'Submitting Request...' : 'Submit Catering Request'}
          </button>
        </form>
      )}
    </div>
  )
}
