import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { BUSINESS_CONFIG } from '../config/business'
import { FOOD_ITEMS } from '../data/foodItems'
import { buildWhatsAppLink } from '../utils/whatsapp'

const AppContext = createContext(null)

const CART_STORAGE_KEY = 'blb_static_cart'
const DEMO_ORDERS_STORAGE_KEY = 'blb_demo_order_refs'

function loadStoredCartItems() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    // Rehydrate against canonical static catalog so prices/images/availability stay consistent
    return parsed
      .map((entry) => {
        const food = FOOD_ITEMS.find((item) => item.id === Number(entry.id))
        const qty = Math.max(1, Number(entry.quantity) || 1)
        if (!food || !food.availability) return null
        return {
          id: food.id,
          food_item_id: food.id,
          name: food.name,
          price: food.price,
          image: food.image,
          dietary_type: food.dietary_type,
          meal_type: food.meal_type,
          quantity: qty,
          food_item: food,
        }
      })
      .filter(Boolean)
  } catch {
    return []
  }
}

function loadDemoOrderRefs() {
  try {
    const raw = localStorage.getItem(DEMO_ORDERS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function AppProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => loadStoredCartItems())
  const [demoOrderRefs, setDemoOrderRefs] = useState(() => loadDemoOrderRefs())
  const [toast, setToast] = useState(null)

  useEffect(() => {
    try {
      const minimal = cartItems.map((ci) => ({ id: ci.food_item_id, quantity: ci.quantity }))
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(minimal))
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems])

  useEffect(() => {
    try {
      localStorage.setItem(DEMO_ORDERS_STORAGE_KEY, JSON.stringify(demoOrderRefs.slice(0, 10)))
    } catch {
      // Ignore storage quota errors
    }
  }, [demoOrderRefs])

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() })
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3800 ? null : prev))
    }, 4000)
  }, [])

  const addToCart = useCallback(
    (foodOrId, quantity = 1) => {
      const foodId = typeof foodOrId === 'object' ? foodOrId.id : Number(foodOrId)
      const food = FOOD_ITEMS.find((item) => item.id === foodId)
      if (!food || !food.availability) {
        notify('This food item is currently unavailable.', 'error')
        return false
      }
      setCartItems((prev) => {
        const existing = prev.find((ci) => ci.food_item_id === food.id)
        if (existing) {
          return prev.map((ci) =>
            ci.food_item_id === food.id ? { ...ci, quantity: ci.quantity + quantity } : ci
          )
        }
        return [
          ...prev,
          {
            id: food.id,
            food_item_id: food.id,
            name: food.name,
            price: food.price,
            image: food.image,
            dietary_type: food.dietary_type,
            meal_type: food.meal_type,
            quantity,
            food_item: food,
          },
        ]
      })
      notify('Added to your lunch box!')
      return true
    },
    [notify]
  )

  const updateCartQty = useCallback(
    (foodItemId, nextQty) => {
      const qty = Number(nextQty)
      if (qty <= 0) {
        setCartItems((prev) => prev.filter((ci) => ci.food_item_id !== foodItemId))
        notify('Item removed from cart.', 'info')
        return
      }
      setCartItems((prev) =>
        prev.map((ci) => (ci.food_item_id === foodItemId ? { ...ci, quantity: qty } : ci))
      )
    },
    [notify]
  )

  const removeFromCart = useCallback(
    (foodItemId) => {
      setCartItems((prev) => prev.filter((ci) => ci.food_item_id !== foodItemId))
      notify('Item removed from cart.', 'info')
    },
    [notify]
  )

  const clearCart = useCallback(() => {
    setCartItems([])
  }, [])

  const recordDemoOrderRef = useCallback((summary) => {
    setDemoOrderRefs((prev) => [summary, ...prev].slice(0, 10))
  }, [])

  const cart = useMemo(() => {
    const subtotal = cartItems.reduce((sum, ci) => sum + Number(ci.price) * ci.quantity, 0)
    const deliveryFee = 0
    const totalAmount = subtotal + deliveryFee
    return {
      items: cartItems,
      subtotal,
      delivery_fee: deliveryFee,
      total_amount: totalAmount,
    }
  }, [cartItems])

  const cartCount = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.quantity, 0),
    [cartItems]
  )

  const whatsappUrl = useCallback(
    (customText = `Hello ${BUSINESS_CONFIG.businessName}! I would like to know more about your meals.`) =>
      buildWhatsAppLink(customText),
    []
  )

  return (
    <AppContext.Provider
      value={{
        business: BUSINESS_CONFIG,
        cart,
        cartCount,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        demoOrderRefs,
        recordDemoOrderRef,
        toast,
        notify,
        whatsappUrl,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 rounded-2xl border px-4 py-3 text-xs font-bold shadow-xl backdrop-blur-sm transition ${
            toast.type === 'error'
              ? 'border-red-300 bg-red-900 text-white'
              : toast.type === 'info'
                ? 'border-gold-400 bg-forest-900 text-gold-200'
                : 'border-emerald-400 bg-forest-950 text-gold-200'
          }`}
        >
          {toast.message}
        </div>
      )}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
