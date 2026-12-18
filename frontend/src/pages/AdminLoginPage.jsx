import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { api, getErrorMessage } from '../api/client'
import { useApp } from '../context/AppContext'

export default function AdminLoginPage() {
  const { loginAdmin, notify } = useApp()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await api.post('/api/admin/auth/login', form)
      loginAdmin(data.access_token, data.user)
      notify(`Signed in as ${data.user.full_name}`)
      navigate('/admin')
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="overflow-hidden rounded-3xl border border-gold-500/40 bg-white shadow-forest">
        <div className="brand-gradient px-6 py-6 text-center text-cream-100">
          <img
            src="/logo.png"
            alt="Buji's Lunch Box"
            className="mx-auto h-16 w-16 rounded-full border-2 border-gold-500 bg-white p-0.5 object-contain"
          />
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-forest-800 px-3 py-1 text-[11px] font-bold text-gold-300 border border-gold-500/30">
            <ShieldCheck className="h-3.5 w-3.5" />
            Authorized Admin Portal
          </div>
          <h1 className="font-display text-2xl font-bold text-white mt-2">Admin Dashboard Sign In</h1>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-forest-800 mb-1">Admin Email</label>
            <input
              type="email"
              required
              placeholder="admin@bujislunchbox.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-forest-800 mb-1">Password</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-forest-800 hover:bg-forest-900 py-3 text-sm font-bold text-gold-200 transition disabled:opacity-60"
          >
            {loading ? 'Verifying...' : 'Enter Admin Dashboard'}
          </button>
        </form>
      </div>
    </div>
  )
}
