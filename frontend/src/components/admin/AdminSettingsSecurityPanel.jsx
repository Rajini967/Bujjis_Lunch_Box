import { useEffect, useState } from 'react'
import { MapPin, Plus, Trash2, Upload } from 'lucide-react'
import { api, getErrorMessage } from '../../api/client'
import ConfirmDialog from '../ConfirmDialog'
import { useApp } from '../../context/AppContext'

export default function AdminSettingsSecurityPanel() {
  const { notify, fetchSettings } = useApp()
  const [bizSettings, setBizSettings] = useState({})
  const [areas, setAreas] = useState([])
  const [plans, setPlans] = useState([])
  const [planPrices, setPlanPrices] = useState({})
  const [messages, setMessages] = useState([])
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onConfirm: null })

  const [areaForm, setAreaForm] = useState({
    name: '',
    postal_codes: '',
    delivery_fee: '30',
    min_order_amount: '0',
    estimated_time: '35-45 mins',
  })

  const loadData = async () => {
    const [sRes, aRes, pRes, mRes] = await Promise.all([
      api.get('/api/admin/settings'),
      api.get('/api/admin/delivery-areas'),
      api.get('/api/admin/subscription-plans'),
      api.get('/api/admin/contact-messages'),
    ])
    setBizSettings(sRes.data)
    setAreas(aRes.data)
    setPlans(pRes.data)
    const priceMap = {}
    pRes.data.forEach((p) => {
      priceMap[p.id] = String(p.price)
    })
    setPlanPrices(priceMap)
    setMessages(mRes.data)
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingLogo(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const { data } = await api.post('/api/admin/upload-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setBizSettings((s) => ({ ...s, logo_url: data.image_url }))
      notify('Logo uploaded! Click Save Settings to apply.')
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleSaveSettings = async (e) => {
    e.preventDefault()
    try {
      await api.put('/api/admin/settings', { settings: bizSettings })
      await fetchSettings()
      notify('Business settings updated!')
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  const handleCreateArea = async (e) => {
    e.preventDefault()
    try {
      await api.post('/api/admin/delivery-areas', {
        ...areaForm,
        delivery_fee: Number(areaForm.delivery_fee || 0),
        min_order_amount: Number(areaForm.min_order_amount || 0),
      })
      setAreaForm({ name: '', postal_codes: '', delivery_fee: '30', min_order_amount: '0', estimated_time: '35-45 mins' })
      notify('Delivery area added!')
      loadData()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  const toggleArea = async (area) => {
    await api.put(`/api/admin/delivery-areas/${area.id}`, { is_active: !area.is_active })
    loadData()
  }

  const deleteArea = (area) => {
    setConfirmState({
      open: true,
      title: 'Delete Delivery Area',
      message: `Are you sure you want to delete delivery area "${area.name}"?`,
      onConfirm: async () => {
        setConfirmState((s) => ({ ...s, open: false }))
        await api.delete(`/api/admin/delivery-areas/${area.id}`)
        notify('Delivery area deleted.', 'info')
        loadData()
      },
    })
  }

  const savePlanPrice = async (planId) => {
    const val = Number(planPrices[planId])
    if (isNaN(val) || val <= 0) {
      notify('Please enter a valid price.', 'error')
      return
    }
    try {
      await api.put(`/api/admin/subscription-plans/${planId}`, { price: val })
      notify('Subscription plan price updated!')
      loadData()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  const resolveMessage = async (id, val) => {
    await api.patch(`/api/admin/contact-messages/${id}?is_resolved=${val}`)
    loadData()
  }

  return (
    <div className="space-y-8">
      {/* General Business Settings, Logo, Timings & Delivery Charges */}
      <form onSubmit={handleSaveSettings} className="rounded-2xl border border-cream-300 bg-white p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cream-200 pb-4">
          <div>
            <h3 className="font-display text-xl font-bold text-forest-900">Business Information, Timings &amp; Charges</h3>
            <p className="text-xs text-forest-700">
              Update business name, logo, phone, WhatsApp, address, lunch/dinner timings, and delivery charges.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-forest-700 bg-forest-50 px-4 py-2 text-xs font-bold text-forest-900">
            <Upload className="h-3.5 w-3.5" />
            {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
            <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(bizSettings)
            .filter(([key]) => key !== 'razorpay_enabled')
            .map(([key, val]) => (
              <div key={key}>
                <label className="block text-[11px] font-bold uppercase text-forest-800 mb-1">
                  {key.replace(/_/g, ' ')}
                </label>
                <input
                  type="text"
                  value={val}
                  onChange={(e) => setBizSettings({ ...bizSettings, [key]: e.target.value })}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
                />
              </div>
            ))}
        </div>
        <button type="submit" className="rounded-full bg-forest-800 hover:bg-forest-900 px-6 py-2.5 text-xs font-bold text-gold-200">
          Save Business Settings
        </button>
      </form>

      {/* Delivery Areas & Per-Area Charges */}
      <div className="rounded-2xl border border-cream-300 bg-white p-6 space-y-4 shadow-sm">
        <h3 className="font-display text-xl font-bold text-forest-900 flex items-center gap-2">
          <MapPin className="h-5 w-5 text-gold-600" />
          Delivery Areas &amp; Charges
        </h3>
        <form onSubmit={handleCreateArea} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <input
            type="text"
            required
            placeholder="Area Name"
            value={areaForm.name}
            onChange={(e) => setAreaForm({ ...areaForm, name: e.target.value })}
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs sm:col-span-2"
          />
          <input
            type="text"
            placeholder="PIN Codes"
            value={areaForm.postal_codes}
            onChange={(e) => setAreaForm({ ...areaForm, postal_codes: e.target.value })}
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
          />
          <input
            type="number"
            step="0.01"
            required
            placeholder="Fee (₹)"
            value={areaForm.delivery_fee}
            onChange={(e) => setAreaForm({ ...areaForm, delivery_fee: e.target.value })}
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
          />
          <input
            type="text"
            placeholder="ETA (35-45 mins)"
            value={areaForm.estimated_time}
            onChange={(e) => setAreaForm({ ...areaForm, estimated_time: e.target.value })}
            className="rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
          />
          <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-full bg-forest-800 px-4 py-2 text-xs font-bold text-gold-200">
            <Plus className="h-3.5 w-3.5" /> Add Area
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream-100 uppercase text-forest-800">
              <tr>
                <th className="px-3 py-2.5">Area</th>
                <th className="px-3 py-2.5">PIN Codes</th>
                <th className="px-3 py-2.5">Fee</th>
                <th className="px-3 py-2.5">ETA</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {areas.map((a) => (
                <tr key={a.id}>
                  <td className="px-3 py-2.5 font-bold text-forest-900">{a.name}</td>
                  <td className="px-3 py-2.5">{a.postal_codes || '—'}</td>
                  <td className="px-3 py-2.5 font-bold">₹{Number(a.delivery_fee).toFixed(2)}</td>
                  <td className="px-3 py-2.5">{a.estimated_time}</td>
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleArea(a)}
                      className={`rounded-full px-2.5 py-0.5 font-bold ${a.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'}`}
                    >
                      {a.is_active ? 'Active' : 'Disabled'}
                    </button>
                  </td>
                  <td className="px-3 py-2.5">
                    <button type="button" onClick={() => deleteArea(a)} className="text-red-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Subscription Prices Quick Editor */}
      <div className="rounded-2xl border border-cream-300 bg-white p-6 space-y-4 shadow-sm">
        <h3 className="font-display text-xl font-bold text-forest-900">Subscription Plan Prices</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((p) => (
            <div key={p.id} className="rounded-xl border border-cream-200 bg-cream-50 p-3.5 space-y-2 text-xs">
              <p className="font-bold text-forest-900">{p.name}</p>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  value={planPrices[p.id] ?? ''}
                  onChange={(e) => setPlanPrices((prev) => ({ ...prev, [p.id]: e.target.value }))}
                  className="w-full rounded-lg border border-cream-300 bg-white px-2.5 py-1.5 font-bold"
                />
                <button
                  type="button"
                  onClick={() => savePlanPrice(p.id)}
                  className="rounded-lg bg-forest-800 px-3 py-1.5 font-bold text-gold-200 shrink-0"
                >
                  Save
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Customer Contact Inquiries */}
      <div className="rounded-2xl border border-cream-300 bg-white p-6 space-y-3 shadow-sm">
        <h3 className="font-display text-xl font-bold text-forest-900">Customer Inquiries ({messages.length})</h3>
        {messages.length === 0 ? (
          <p className="text-sm text-forest-800/75">No contact messages yet.</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="rounded-xl border border-cream-200 bg-cream-50 p-4 text-xs flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="font-bold text-forest-900">
                  {m.name} • {m.phone} {m.email && `• ${m.email}`}
                </p>
                {m.subject && <p className="font-semibold text-gold-800">{m.subject}</p>}
                <p className="text-forest-800/80">{m.message}</p>
              </div>
              <button
                type="button"
                onClick={() => resolveMessage(m.id, !m.is_resolved)}
                className={`rounded-full px-3 py-1 font-bold ${m.is_resolved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}
              >
                {m.is_resolved ? 'Resolved' : 'Mark Resolved'}
              </button>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel="Delete"
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  )
}
