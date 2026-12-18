import { Minus, Plus, ShoppingBag } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { resolveImageUrl } from '../api/client'
import { useApp } from '../context/AppContext'
import DietaryBadge from './DietaryBadge'

export default function FoodCard({ item, specialPrice = null }) {
  const { cart, addToCart, updateCartQty, user } = useApp()
  const navigate = useNavigate()

  const cartItem = (cart.items || []).find((ci) => ci.food_item_id === item.id)
  const effectivePrice = Number(specialPrice ?? item.price)

  const handleAdd = async () => {
    if (!user) {
      navigate('/auth')
      return
    }
    await addToCart(item.id, 1)
  }

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl bg-white border border-cream-300 shadow-sm hover:shadow-forest transition-all duration-300">
      <div className="relative h-48 overflow-hidden bg-forest-950">
        <img
          src={resolveImageUrl(item.image_url)}
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="rounded-full bg-white/95 px-2.5 py-1 shadow-sm backdrop-blur-sm">
            <DietaryBadge type={item.dietary_type} showLabel />
          </span>
          {item.package_tag && item.package_tag !== 'daily' && (
            <span className="rounded-full bg-forest-900/90 text-gold-300 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide">
              {item.package_tag}
            </span>
          )}
        </div>
        {!item.is_available && (
          <div className="absolute inset-0 bg-forest-950/65 flex items-center justify-center">
            <span className="rounded-full bg-red-900/90 text-white px-3.5 py-1 text-xs font-semibold tracking-wide">
              Currently Sold Out
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-forest-900 leading-snug">
            {item.name}
          </h3>
        </div>
        <p className="mt-1.5 text-sm text-forest-800/75 line-clamp-2 flex-1">
          {item.description}
        </p>

        <div className="mt-4 pt-3 border-t border-cream-200 flex items-center justify-between gap-3">
          <div>
            <span className="text-lg font-bold text-forest-900">
              ₹{effectivePrice.toFixed(0)}
            </span>
            {specialPrice && Number(specialPrice) < Number(item.price) && (
              <span className="ml-1.5 text-xs text-stone-400 line-through">
                ₹{Number(item.price).toFixed(0)}
              </span>
            )}
          </div>

          {!item.is_available ? (
            <span className="text-xs font-semibold text-red-700">Unavailable</span>
          ) : cartItem ? (
            <div className="inline-flex items-center rounded-full border border-forest-700 bg-forest-50">
              <button
                type="button"
                onClick={() => updateCartQty(item.id, cartItem.quantity - 1)}
                className="p-1.5 text-forest-800 hover:bg-forest-100 rounded-l-full"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="px-2.5 text-sm font-bold text-forest-900">
                {cartItem.quantity}
              </span>
              <button
                type="button"
                onClick={() => updateCartQty(item.id, cartItem.quantity + 1)}
                className="p-1.5 text-forest-800 hover:bg-forest-100 rounded-r-full"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex items-center gap-1.5 rounded-full bg-forest-800 hover:bg-forest-900 text-gold-200 px-4 py-2 text-xs font-semibold transition-colors shadow-sm"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Add Box
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
