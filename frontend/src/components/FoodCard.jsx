import { MessageCircle } from 'lucide-react'
import { resolveImageUrl } from '../config/business'
import { buildQuickItemWhatsAppMessage, buildWhatsAppLink } from '../utils/whatsapp'
import DietaryBadge from './DietaryBadge'

export default function FoodCard({ item, specialPrice = null }) {
  const effectivePrice = Number(specialPrice ?? item.price)
  const isAvailable = item.availability ?? item.is_available ?? true
  const waHref = buildWhatsAppLink(buildQuickItemWhatsAppMessage(item))

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl bg-white border border-cream-300 shadow-sm hover:shadow-forest transition-all duration-300">
      <div className="relative h-52 overflow-hidden bg-forest-950">
        <img
          src={resolveImageUrl(item.image || item.image_url)}
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="rounded-full bg-white/95 px-2.5 py-1 shadow-sm backdrop-blur-sm">
            <DietaryBadge type={item.dietary_type} showLabel />
          </span>
        </div>
        {!isAvailable && (
          <div className="absolute inset-0 bg-forest-950/65 flex items-center justify-center">
            <span className="rounded-full bg-red-900/90 text-white px-3.5 py-1 text-xs font-semibold tracking-wide">
              Currently Sold Out
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-xl font-bold text-forest-900 leading-snug">
            {item.name}
          </h3>
        </div>

        {Array.isArray(item.basicItems) && item.basicItems.length > 0 && (
          <div className="mt-3 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gold-700 mb-1.5">
              Basic Meal Items
            </p>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-forest-900/85">
              {item.basicItems.map((entry) => (
                <li key={entry} className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold-600 shrink-0" />
                  <span>{entry}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="mt-3 text-xs text-forest-800/75 leading-relaxed">
          {item.description}
        </p>

        <div className="mt-4 pt-3 border-t border-cream-200 flex items-center justify-between gap-3">
          <div>
            {item.pricePrefix && (
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-forest-700">
                {item.pricePrefix.trim()}
              </span>
            )}
            <span className="text-xl font-bold text-forest-900">
              ₹{effectivePrice.toFixed(0)}
            </span>
          </div>

          {!isAvailable ? (
            <span className="text-xs font-semibold text-red-700">Unavailable</span>
          ) : (
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 hover:bg-emerald-600 text-white px-4 py-2 text-xs font-semibold transition-colors shadow-sm"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp Order
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
