import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react'
import { resolveImageUrl } from '../config/business'
import DietaryBadge from '../components/DietaryBadge'
import { useApp } from '../context/AppContext'
import {
  buildOrderWhatsAppMessage,
  buildWhatsAppLink,
  generateDemoRef,
} from '../utils/whatsapp'

export default function CartCheckoutPage() {
  const {
    business,
    cart,
    updateCartQty,
    removeFromCart,
    clearCart,
    demoOrderRefs,
    recordDemoOrderRef,
    notify,
  } = useApp()

  const [customerName, setCustomerName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [landmark, setLandmark] = useState('')
  const [mealSlot, setMealSlot] = useState('lunch')
  const [customerNotes, setCustomerNotes] = useState('')
  const [formError, setFormError] = useState('')
  const [handoffOrder, setHandoffOrder] = useState(null)

  const items = cart.items || []

  const handlePlaceOrder = (e) => {
    e.preventDefault()
    setFormError('')

    const cleanName = customerName.trim()
    const digitsPhone = phone.replace(/[^0-9]/g, '')
    const cleanAddress = address.trim()

    if (cleanName.length < 2) {
      const msg = 'Please enter your full name (at least 2 characters).'
      setFormError(msg)
      notify(msg, 'error')
      return
    }
    if (digitsPhone.length < 10) {
      const msg = 'Please enter a valid 10-digit mobile number.'
      setFormError(msg)
      notify(msg, 'error')
      return
    }
    if (cleanAddress.length < 5) {
      const msg = 'Please enter your complete delivery address.'
      setFormError(msg)
      notify(msg, 'error')
      return
    }

    const orderRef = generateDemoRef('BLB')
    const message = buildOrderWhatsAppMessage({
      orderRef,
      customerName: cleanName,
      phone: phone.trim(),
      address: cleanAddress,
      landmark: landmark.trim(),
      mealSlot,
      customerNotes: customerNotes.trim(),
      items,
      subtotal: cart.subtotal,
      deliveryFee: cart.delivery_fee,
      totalAmount: cart.total_amount,
    })
    const waUrl = buildWhatsAppLink(message)

    // Store only non-sensitive demo reference metadata in browser localStorage
    recordDemoOrderRef({
      orderNumber: orderRef,
      createdAt: new Date().toISOString(),
      totalAmount: Number(cart.total_amount.toFixed(2)),
      mealSlot,
      itemsCount: items.reduce((sum, ci) => sum + ci.quantity, 0),
    })

    setHandoffOrder({
      orderNumber: orderRef,
      mealSlot,
      subtotal: cart.subtotal,
      deliveryFee: cart.delivery_fee,
      totalAmount: cart.total_amount,
      message,
      waUrl,
    })

    clearCart()
    window.open(waUrl, '_blank', 'noopener,noreferrer')
    notify('WhatsApp message prepared. Please press Send in WhatsApp!', 'info')
  }

  if (handoffOrder) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-3xl border-2 border-gold-500/70 bg-white p-8 text-center shadow-forest space-y-5">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-700" />
          <h1 className="font-display text-3xl font-bold text-forest-900">
            Almost Done — Send on WhatsApp
          </h1>
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-left text-xs text-amber-950 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-800" />
            <p className="leading-relaxed">
              <strong>Important:</strong> Your order is <strong>not received</strong> by {business.businessName} until you manually press <strong>Send</strong> inside WhatsApp. This static website cannot submit or verify WhatsApp delivery automatically.
            </p>
          </div>

          <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4 text-sm space-y-1.5 text-left">
            <div className="flex justify-between">
              <span className="text-forest-700">Demo Reference (Local)</span>
              <span className="font-mono font-bold text-forest-900">{handoffOrder.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-forest-700">Meal Slot</span>
              <span className="font-semibold text-forest-900 capitalize">{handoffOrder.mealSlot}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-forest-700">Payment Method</span>
              <span className="font-bold text-forest-900">Cash on Delivery (COD)</span>
            </div>
            <div className="flex justify-between border-t border-cream-200 pt-2">
              <span className="font-bold text-forest-900">Final Total (COD)</span>
              <span className="font-bold text-lg text-forest-900">₹{Number(handoffOrder.totalAmount).toFixed(2)}</span>
            </div>
          </div>

          <details className="rounded-2xl border border-cream-300 bg-cream-50 p-3.5 text-left text-xs text-forest-800">
            <summary className="cursor-pointer font-bold text-forest-900">
              Preview Prefilled WhatsApp Order Message
            </summary>
            <pre className="mt-2 whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-forest-800/90">
              {handoffOrder.message}
            </pre>
          </details>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <a
              href={handoffOrder.waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-600 px-6 py-3 text-xs font-bold text-white transition"
            >
              <MessageCircle className="h-4 w-4" />
              Open &amp; Send Order in WhatsApp
            </a>
            <Link
              to="/menu"
              className="rounded-full border border-forest-700 px-6 py-3 text-xs font-bold text-forest-900 hover:bg-forest-50 transition"
            >
              Back to Menu
            </Link>
          </div>

          <p className="text-[11px] text-forest-800/65">
            Demo mode: reference numbers are saved only in this browser&apos;s localStorage, not in a central server database.
          </p>
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-6">
        <div>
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

        {demoOrderRefs.length > 0 && (
          <div className="rounded-2xl border border-cream-300 bg-white p-5 text-left shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-forest-900">Recent WhatsApp Demo References</h2>
              <span className="rounded-full bg-cream-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-forest-800">
                Browser Local Only
              </span>
            </div>
            <div className="divide-y divide-cream-200 text-xs">
              {demoOrderRefs.map((ref) => (
                <div key={ref.orderNumber} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono font-bold text-forest-900">{ref.orderNumber}</p>
                    <p className="text-forest-800/70 capitalize">
                      {ref.itemsCount} item(s) • {ref.mealSlot} • COD Only
                    </p>
                  </div>
                  <span className="font-bold text-forest-900">₹{Number(ref.totalAmount).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold text-forest-900 mb-8">Your Lunch Box &amp; COD Checkout</h1>

      <form onSubmit={handlePlaceOrder} noValidate className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          {/* Cart Items */}
          <div className="rounded-2xl border border-cream-300 bg-white p-5 shadow-sm space-y-4">
            <h2 className="font-display text-lg font-bold text-forest-900">Order Items ({items.length})</h2>
            <div className="divide-y divide-cream-200">
              {items.map((ci) => (
                <div key={ci.id} className="py-4 flex items-center gap-4">
                  <img
                    src={resolveImageUrl(ci.image)}
                    alt={ci.name}
                    className="h-16 w-16 rounded-xl object-cover shrink-0 border border-cream-300"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <DietaryBadge type={ci.dietary_type} />
                      <h3 className="font-bold text-sm text-forest-900 truncate">{ci.name}</h3>
                    </div>
                    <p className="text-xs text-forest-800/70 mt-0.5">
                      ₹{Number(ci.price).toFixed(2)} each • Line total: ₹{(Number(ci.price) * ci.quantity).toFixed(2)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-full border border-forest-700 bg-forest-50">
                      <button
                        type="button"
                        onClick={() => updateCartQty(ci.food_item_id, ci.quantity - 1)}
                        className="p-1.5 text-forest-800"
                        aria-label={`Decrease quantity for ${ci.name}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-bold">{ci.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(ci.food_item_id, ci.quantity + 1)}
                        className="p-1.5 text-forest-800"
                        aria-label={`Increase quantity for ${ci.name}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(ci.food_item_id)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                      aria-label={`Remove ${ci.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Delivery Details */}
          <div className="rounded-2xl border border-cream-300 bg-white p-5 shadow-sm space-y-4">
            <h2 className="font-display text-lg font-bold text-forest-900 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-gold-600" />
              Customer &amp; Delivery Details
            </h2>

            {formError && (
              <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
                {formError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Your full name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                Delivery Address *
              </label>
              <textarea
                rows={2}
                required
                placeholder="House / Flat No., Street, Area, City, PIN"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-forest-800 mb-1.5">
                Landmark (Optional)
              </label>
              <input
                type="text"
                placeholder="Near park, apartment gate, etc."
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                className="w-full rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Checkout Summary (Cash on Delivery Only) */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-cream-300 bg-white p-6 shadow-sm space-y-5 sticky top-24">
            <h2 className="font-display text-xl font-bold text-forest-900">Order Summary</h2>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-forest-800 mb-2">
                Delivery Timing
              </label>
              <div className="rounded-xl border border-forest-800 bg-forest-50 p-3 text-xs space-y-1">
                <p className="font-bold text-forest-900">
                  Lunch Delivery: {business.lunchTimings}
                </p>
                <p className="text-forest-800/75">
                  Dinner Delivery: {business.dinnerTimings}
                </p>
              </div>
            </div>

            {/* Cash on Delivery Only Notice */}
            <div className="rounded-xl border border-emerald-400/60 bg-emerald-50 p-3.5 flex items-start gap-3">
              <Banknote className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-forest-900">Payment Method: Cash on Delivery Only</p>
                <p className="text-[11px] text-forest-800/80 mt-0.5">
                  No online payment required. Pay cash directly upon meal delivery after confirming on WhatsApp.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-forest-800 mb-1.5">
                Customer Instructions (Optional)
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
                <span>Items Total (Starting Price)</span>
                <span>₹{Number(cart.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-forest-800/80 text-xs">
                <span>Delivery Charges</span>
                <span>Confirmed on WhatsApp</span>
              </div>
              <div className="flex justify-between border-t border-cream-200 pt-2 text-base font-bold text-forest-900">
                <span>Estimated Total (COD)</span>
                <span>₹{Number(cart.total_amount).toFixed(2)}</span>
              </div>
              <p className="text-[11px] text-forest-800/75 pt-1">
                Daily menu may vary and is decided by {business.businessName}. Starting prices shown (Veg ₹150 / Non-Veg ₹200).
              </p>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold-500 hover:bg-gold-400 py-3.5 text-sm font-bold text-forest-950 shadow-gold transition"
            >
              <MessageCircle className="h-4 w-4" />
              Place Order via WhatsApp (COD ₹{Number(cart.total_amount).toFixed(2)})
            </button>

            <p className="text-[11px] text-center text-forest-800/70">
              Clicking Place Order opens WhatsApp with your complete order summary. Press Send in WhatsApp to complete.
            </p>
          </div>
        </div>
      </form>
    </div>
  )
}
