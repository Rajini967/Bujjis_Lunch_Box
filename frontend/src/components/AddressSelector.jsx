import { useEffect, useState } from 'react'
import { MapPin, Plus } from 'lucide-react'
import { api, getErrorMessage } from '../api/client'
import { useApp } from '../context/AppContext'

const EMPTY_ADDR = {
  label: 'Home',
  recipient_name: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  landmark: '',
  city: '',
  state: '',
  postal_code: '',
  delivery_instructions: '',
  is_default: true,
}

export default function AddressSelector({ selectedAddressId, onSelectAddressId, inlineAddress, onChangeInlineAddress }) {
  const { user, notify } = useApp()
  const [addresses, setAddresses] = useState([])
  const [showNewForm, setShowNewForm] = useState(false)
  const [form, setForm] = useState({
    ...EMPTY_ADDR,
    recipient_name: user?.full_name || '',
    phone: user?.phone || '',
  })
  const [saving, setSaving] = useState(false)

  const loadAddresses = async () => {
    try {
      const { data } = await api.get('/api/auth/addresses')
      setAddresses(data)
      if (data.length > 0 && !selectedAddressId) {
        const def = data.find((a) => a.is_default) || data[0]
        onSelectAddressId(def.id)
      }
      if (data.length === 0) {
        setShowNewForm(true)
      }
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (user) loadAddresses()
  }, [user])

  const handleSaveNew = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data } = await api.post('/api/auth/addresses', form)
      setAddresses((prev) => [data, ...prev.map((a) => ({ ...a, is_default: form.is_default ? false : a.is_default }))])
      onSelectAddressId(data.id)
      setShowNewForm(false)
      notify('Delivery address saved!')
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-bold text-forest-900 flex items-center gap-2">
          <MapPin className="h-4 w-4 text-gold-600" />
          Delivery Address
        </h3>
        {addresses.length > 0 && (
          <button
            type="button"
            onClick={() => setShowNewForm((s) => !s)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 hover:text-forest-900"
          >
            <Plus className="h-3.5 w-3.5" />
            {showNewForm ? 'Choose Saved Address' : 'Add New Address'}
          </button>
        )}
      </div>

      {!showNewForm && addresses.length > 0 && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {addresses.map((addr) => (
            <label
              key={addr.id}
              className={`cursor-pointer rounded-xl border p-3.5 text-sm transition ${
                selectedAddressId === addr.id
                  ? 'border-forest-800 bg-forest-50 ring-1 ring-forest-800'
                  : 'border-cream-300 bg-white hover:border-gold-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-forest-900">{addr.label}</span>
                <input
                  type="radio"
                  name="delivery_address"
                  checked={selectedAddressId === addr.id}
                  onChange={() => {
                    onSelectAddressId(addr.id)
                    if (onChangeInlineAddress) onChangeInlineAddress(null)
                  }}
                  className="accent-forest-800"
                />
              </div>
              <p className="mt-1 font-medium text-forest-900">{addr.recipient_name} • {addr.phone}</p>
              <p className="text-xs text-forest-800/75 mt-0.5">
                {addr.address_line1}{addr.address_line2 ? `, ${addr.address_line2}` : ''}, {addr.city}, {addr.state} - {addr.postal_code}
              </p>
            </label>
          ))}
        </div>
      )}

      {showNewForm && (
        <form onSubmit={handleSaveNew} className="rounded-xl border border-cream-300 bg-cream-50 p-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Label (Home, Office)"
              required
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              className="rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Recipient Name"
              required
              value={form.recipient_name}
              onChange={(e) => setForm({ ...form, recipient_name: e.target.value })}
              className="rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm"
            />
            <input
              type="tel"
              placeholder="Phone Number"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            placeholder="House / Flat No., Street, Area"
            required
            value={form.address_line1}
            onChange={(e) => setForm({ ...form, address_line1: e.target.value })}
            className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Apartment / Landmark (Optional)"
              value={form.landmark}
              onChange={(e) => setForm({ ...form, landmark: e.target.value })}
              className="rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="City"
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="State"
              required
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="PIN / Postal Code"
              required
              value={form.postal_code}
              onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
              className="rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-forest-800 hover:bg-forest-900 px-5 py-2 text-xs font-bold text-gold-200 transition disabled:opacity-60"
          >
            {saving ? 'Saving Address...' : 'Save & Use This Address'}
          </button>
        </form>
      )}
    </div>
  )
}
