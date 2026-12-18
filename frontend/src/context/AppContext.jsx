import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, getErrorMessage } from '../api/client'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [settings, setSettings] = useState({})
  const [user, setUser] = useState(null)
  const [admin, setAdmin] = useState(null)
  const [cart, setCart] = useState({ items: [], subtotal: 0, delivery_fee: 0, tax_amount: 0, total_amount: 0 })
  const [toast, setToast] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() })
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3800 ? null : prev))
    }, 4000)
  }, [])

  const fetchSettings = useCallback(async () => {
    try {
      const { data } = await api.get('/api/public/settings')
      setSettings(data || {})
    } catch {
      // Keep graceful empty object if backend is starting
    }
  }, [])

  const fetchCart = useCallback(async () => {
    if (!localStorage.getItem('blb_customer_token')) {
      setCart({ items: [], subtotal: 0, delivery_fee: 0, tax_amount: 0, total_amount: 0 })
      return
    }
    try {
      const { data } = await api.get('/api/cart')
      setCart(data)
    } catch {
      setCart({ items: [], subtotal: 0, delivery_fee: 0, tax_amount: 0, total_amount: 0 })
    }
  }, [])

  const loadSessions = useCallback(async () => {
    setAuthLoading(true)
    const custToken = localStorage.getItem('blb_customer_token')
    const adminToken = localStorage.getItem('blb_admin_token')

    if (custToken) {
      try {
        const { data } = await api.get('/api/auth/me')
        setUser(data)
        await fetchCart()
      } catch {
        localStorage.removeItem('blb_customer_token')
        setUser(null)
      }
    }

    if (adminToken) {
      try {
        const { data } = await api.get('/api/admin/auth/me')
        setAdmin(data)
      } catch {
        localStorage.removeItem('blb_admin_token')
        setAdmin(null)
      }
    }
    setAuthLoading(false)
  }, [fetchCart])

  useEffect(() => {
    fetchSettings()
    loadSessions()
  }, [fetchSettings, loadSessions])

  const loginCustomer = (token, userData) => {
    localStorage.setItem('blb_customer_token', token)
    setUser(userData)
    fetchCart()
  }

  const logoutCustomer = () => {
    localStorage.removeItem('blb_customer_token')
    setUser(null)
    setCart({ items: [], subtotal: 0, delivery_fee: 0, tax_amount: 0, total_amount: 0 })
    notify('Signed out successfully.', 'info')
  }

  const loginAdmin = (token, adminData) => {
    localStorage.setItem('blb_admin_token', token)
    setAdmin(adminData)
  }

  const logoutAdmin = () => {
    localStorage.removeItem('blb_admin_token')
    setAdmin(null)
    notify('Admin signed out.', 'info')
  }

  const addToCart = async (foodItemId, quantity = 1) => {
    if (!user) {
      notify('Please sign in to add items to your cart.', 'info')
      return false
    }
    try {
      const { data } = await api.post('/api/cart/items', { food_item_id: foodItemId, quantity })
      setCart(data)
      notify('Added to your lunch box!')
      return true
    } catch (err) {
      notify(getErrorMessage(err), 'error')
      return false
    }
  }

  const updateCartQty = async (foodItemId, quantity) => {
    try {
      const { data } = await api.put(`/api/cart/items/${foodItemId}`, { quantity })
      setCart(data)
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  const removeFromCart = async (foodItemId) => {
    try {
      const { data } = await api.delete(`/api/cart/items/${foodItemId}`)
      setCart(data)
      notify('Item removed from cart.', 'info')
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    }
  }

  const cartCount = (cart.items || []).reduce((acc, item) => acc + item.quantity, 0)

  const whatsappUrl = (customText = "Hello Buji's Lunch Box! I would like to know more about your meals.") => {
    const num = (settings.whatsapp_number || '919876543210').replace(/[^0-9]/g, '')
    return `https://wa.me/${num}?text=${encodeURIComponent(customText)}`
  }

  return (
    <AppContext.Provider
      value={{
        settings,
        fetchSettings,
        user,
        setUser,
        admin,
        authLoading,
        cart,
        cartCount,
        fetchCart,
        addToCart,
        updateCartQty,
        removeFromCart,
        loginCustomer,
        logoutCustomer,
        loginAdmin,
        logoutAdmin,
        toast,
        notify,
        whatsappUrl,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm animate-bounce-once">
          <div
            className={`rounded-xl px-4 py-3 text-sm font-medium shadow-xl border backdrop-blur-sm ${
              toast.type === 'error'
                ? 'bg-red-950/95 text-red-100 border-red-700'
                : toast.type === 'info'
                ? 'bg-forest-900/95 text-cream-100 border-gold-500/40'
                : 'bg-forest-900/95 text-gold-200 border-gold-500/60'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </AppContext.Provider>
  )
}

export function useApp() {
  return useContext(AppContext)
}
