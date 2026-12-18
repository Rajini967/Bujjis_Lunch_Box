import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, getErrorMessage } from '../api/client'
import { useApp } from '../context/AppContext'

export default function AuthPage() {
  const { loginCustomer, notify } = useApp()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (mode === 'login') {
        const { data } = await api.post('/api/auth/login', {
          email: form.email,
          password: form.password,
        })
        loginCustomer(data.access_token, data.user)
        notify(`Welcome back, ${data.user.full_name}!`)
        navigate('/menu')
      } else {
        const { data } = await api.post('/api/auth/register', form)
        loginCustomer(data.access_token, data.user)
        notify(`Welcome to Buji's Lunch Box, ${data.user.full_name}!`)
        navigate('/menu')
      }
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-cream-300 bg-white shadow-forest">
        <div className="brand-gradient px-6 py-6 text-center text-cream-100">
          <img
            src="/logo.png"
            alt="Buji's Lunch Box"
            className="mx-auto h-16 w-16 rounded-full border-2 border-gold-500 bg-white p-0.5 object-contain"
          />
          <h1 className="font-display text-2xl font-bold text-gold-300 mt-3">
            {mode === 'login' ? 'Customer Sign In' : 'Create Your Account'}
          </h1>
          <p className="text-xs text-cream-200/80 mt-1">
            Order fresh lunch boxes, manage subscriptions &amp; track deliveries
          </p>
        </div>

        <div className="p-6 sm:p-8">
          <div className="grid grid-cols-2 rounded-full bg-cream-100 p-1 mb-6 border border-cream-300">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`rounded-full py-2 text-xs font-bold transition ${
                mode === 'login' ? 'bg-forest-800 text-gold-200' : 'text-forest-800'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`rounded-full py-2 text-xs font-bold transition ${
                mode === 'register' ? 'bg-forest-800 text-gold-200' : 'text-forest-800'
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold uppercase text-forest-800 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-forest-800 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1">Email Address</label>
              <input
                type="email"
                required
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
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-gold-500 hover:bg-gold-400 py-3 text-sm font-bold text-forest-950 shadow-gold transition disabled:opacity-60"
            >
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
