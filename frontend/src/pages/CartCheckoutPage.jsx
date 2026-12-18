import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Banknote, CheckCircle2, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react'
import { api, getErrorMessage, resolveImageUrl } from '../api/client'
import AddressSelector from '../components/AddressSelector'
import DietaryBadge from '../components/DietaryBadge'
import { useApp } from '../context/AppContext'

export default function CartCheckoutPage() {
  const { user, authLoading, cart, updateCartQty, removeFromCart, fetchCart, notify } = useApp()

  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [mealSlot, setMealSlot] = useState('lunch')
  const [customerNotes, setCustomerNotes] = useState('')
  const [deliveryAreas, setDeliveryAreas] = useState([])
  const [deliveryArea, setDeliveryArea] = useState('')
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [confirmedOrder, setConfirmedOrder] = useState(null)

  useEffect(() => {
    api.get('/api/public/delivery-areas').then(({ data }) => setDeliveryAreas(data)).catch(() => {})
  }, [])

  if (authLoading) return null

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-gold-600" />
        <h1 className="font-display text-3xl font-bold text-forest-900 mt-4">Sign In to View Your Cart</h1>
        <p className="text-sm text-forest-800/75 mt-2">
          Create an account or sign in to save delivery addresses, place daily orders, and track deliveries.
        </p>
        <Link
          to="/auth"
          className="mt-6 inline-block rounded-full bg-forest-800 hover:bg-forest-900 px-7 py-3 text-sm font-bold text-gold-200 transition"
        >
          Sign In / Register
        </Link>
      </div>
    )
  }

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-3xl border-2 border-emerald-500/50 bg-white p-8 text-center shadow-forest space-y-4">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-700" />
          <h1 className="font-display text-3xl font-bold text-forest-900">Order Placed Successfully!</h1>
          <p className="text-sm text-forest-800/80">
            Thank you for ordering from Buji&apos;s Lunch Box. Please keep cash ready at delivery.
          </p>
          <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4 text-sm space-y-1.5 text-left">
            <div className="flex justify-between">
              <span className="text-forest-700">Order ID</span>
              <span className="font-mono font-bold text-forest-900">{confirmedOrder.order_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-forest-700">Payment Method</span>
              <span className="font-bold text-forest-900">Cash on Delivery (COD)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-forest-700">Payment Status</span>
              <span className="font-bold text-amber-800 capitalize">{confirmedOrder.payment_status}</span>
            </div>
            <div className="flex justify-between border-t border-cream-200 pt-2">
              <span className="font-bold text-forest-900">Amount Payable on Delivery</span>
              <span className="font-bold text-lg text-forest-900">₹{Number(confirmedOrder.total_amount).toFixed(2)}</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/account?tab=orders"
              className="rounded-full bg-forest-800 hover:bg-forest-900 px-6 py-2.5 text-xs font-bold text-gold-200 transition"
            >
              Track Order in My Account
            </Link>
            <Link
              to="/menu"
              className="rounded-full border border-forest-700 px-6 py-2.5 text-xs font-bold text-forest-900 hover:bg-forest-50 transition"
            >
              Order More Meals
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const items = cart.items || []

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return
    try {
      const { data } = await api.post('/api/coupons/validate', {
        code: couponInput.trim(),
        subtotal: Number(cart.subtotal || 0),
      })
      setAppliedCoupon(data)
      notify(`Coupon ${data.code} applied (-₹${data.discount_amount.toFixed(2)})!`)
    } catch (err) {
      setAppliedCoupon(null)
      notify(getErrorMessage(err), 'error')
    }
  }

  const discountVal = Number(appliedCoupon?.discount_amount || 0)
  const payableTotal = Math.max(0, Number(cart.total_amount || 0) - discountVal)

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      notify('Please select or save a delivery address.', 'error')
      return
    }
    setSubmitting(true)
    try {
      const { data } = await api.post('/api/orders', {
        address_id: selectedAddressId,
        meal_slot: mealSlot,
        payment_method: 'cod',
        coupon_code: appliedCoupon?.code || null,
        delivery_area: deliveryArea || null,
        customer_notes: customerNotes,
      })

      await fetchCart()
      setConfirmedOrder(data.order)
      notify(`Order ${data.order.order_number} placed (Cash on Delivery)!`)
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-gold-600" />
        <h1 className="font-display text-3xl font-bold text-forest-900 mt-4">Your Lunch Box Cart is Empty</h1>
        <p className="text-sm text-forest-800/75 mt-2">
          Browse our freshly prepared Veg &amp; Non-Veg lunch boxes and special packages.
        </p>
        <Link
          to="/menu"
          className="mt-6 inline-block rounded-full bg-gold-500 hover:bg-gold-400 px-7 py-3 text-sm font-bold text-forest-950 transition shadow-gold"
        >
          Browse Daily Menu
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-forest-900 mb-8">Your Lunch Box &amp; Checkout</h1>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          {/* Cart Items */}
          <div className="rounded-2xl border border-cream-300 bg-white p-5 shadow-sm space-y-4">
            <h2 className="font-display text-lg font-bold text-forest-900">Order Items ({items.length})</h2>
            <div className="divide-y divide-cream-200">
              {items.map((ci) => (
                <div key={ci.id} className="py-4 flex items-center gap-4">
                  <img
                    src={resolveImageUrl(ci.food_item.image_url)}
                    alt={ci.food_item.name}
                    className="h-16 w-16 rounded-xl object-cover shrink-0 border border-cream-300"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <DietaryBadge type={ci.food_item.dietary_type} />
                      <h3 className="font-bold text-sm text-forest-900 truncate">{ci.food_item.name}</h3>
                    </div>
                    <p className="text-xs text-forest-800/70 mt-0.5">₹{Number(ci.food_item.price).toFixed(2)} each</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-full border border-forest-700 bg-forest-50">
                      <button
                        type="button"
                        onClick={() => updateCartQty(ci.food_item_id, ci.quantity - 1)}
                        className="p-1.5 text-forest-800"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-bold">{ci.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(ci.food_item_id, ci.quantity + 1)}
                        className="p-1.5 text-forest-800"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(ci.food_item_id)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Delivery Address */}
          <div className="rounded-2xl border border-cream-300 bg-white p-5 shadow-sm">
            <AddressSelector
              selectedAddressId={selectedAddressId}
              onSelectAddressId={setSelectedAddressId}
            />
          </div>
        </div>

        {/* Checkout Summary (COD Only) */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-cream-300 bg-white p-6 shadow-sm space-y-5 sticky top-24">
            <h2 className="font-display text-xl font-bold text-forest-900">Order Summary</h2>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-forest-800 mb-2">
                Preferred Meal Slot
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'lunch', label: 'Lunch' },
                  { id: 'dinner', label: 'Dinner' },
                  { id: 'anytime', label: 'ASAP' },
                ].map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setMealSlot(slot.id)}
                    className={`rounded-xl border py-2 text-xs font-bold transition ${
                      mealSlot === slot.id
                        ? 'bg-forest-800 text-gold-200 border-forest-800'
                        : 'bg-cream-50 text-forest-800 border-cream-300'
                    }`}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Cash on Delivery Only Notice */}
            <div className="rounded-xl border border-emerald-400/60 bg-emerald-50 p-3.5 flex items-start gap-3">
              <Banknote className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-forest-900">Payment Method: Cash on Delivery (COD)</p>
                <p className="text-[11px] text-forest-800/80 mt-0.5">
                  Pay in cash directly when your fresh lunch box arrives at your doorstep.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-forest-800 mb-1.5">
                Delivery Area (Optional)
              </label>
              <select
                value={deliveryArea}
                onChange={(e) => setDeliveryArea(e.target.value)}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-xs"
              >
                <option value="">Standard City Zone</option>
                {deliveryAreas.map((a) => (
                  <option key={a.id} value={a.name}>{a.name} ({a.estimated_time})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-forest-800 mb-1.5">
                Coupon / Offer Code
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="h-3.5 w-3.5 text-gold-600 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Enter coupon code"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    className="w-full rounded-xl border border-cream-300 bg-cream-50 pl-8 pr-3 py-2 text-xs font-mono uppercase"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="rounded-xl bg-forest-800 px-4 py-2 text-xs font-bold text-gold-200"
                >
                  Apply
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-forest-800 mb-1.5">
                Cooking / Delivery Notes (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="Less spicy, ring doorbell once, etc."
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-2 border-t border-cream-200 pt-4 text-sm">
              <div className="flex justify-between text-forest-800/80">
                <span>Subtotal</span>
                <span>₹{Number(cart.subtotal).toFixed(2)}</span>
              </div>
              {discountVal > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Discount ({appliedCoupon.code})</span>
                  <span>-₹{discountVal.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-forest-800/80">
                <span>Delivery Fee</span>
                <span>{Number(cart.delivery_fee) === 0 ? 'FREE' : `₹${Number(cart.delivery_fee).toFixed(2)}`}</span>
              </div>
              <div className="flex justify-between text-forest-800/80">
                <span>Taxes (GST)</span>
                <span>₹{Number(cart.tax_amount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-cream-200 pt-2 text-base font-bold text-forest-900">
                <span>Total Cash Payable (COD)</span>
                <span>₹{payableTotal.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handlePlaceOrder}
              className="w-full rounded-full bg-gold-500 hover:bg-gold-400 py-3.5 text-sm font-bold text-forest-950 shadow-gold transition disabled:opacity-60"
            >
              {submitting ? 'Placing Order...' : `Place Order (COD ₹${payableTotal.toFixed(2)})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
