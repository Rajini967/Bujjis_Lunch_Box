import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, Search, UtensilsCrossed } from 'lucide-react'
import FoodCard from '../components/FoodCard'
import { useApp } from '../context/AppContext'
import { FOOD_CATEGORIES, FOOD_ITEMS } from '../data/foodItems'

export default function MenuPage() {
  const { business, whatsappUrl } = useApp()
  const [selectedCategory, setSelectedCategory] = useState('')
  const [dietaryFilter, setDietaryFilter] = useState('')
  const [search, setSearch] = useState('')

  const availableItems = FOOD_ITEMS.filter((i) => i.availability)

  const filteredItems = availableItems.filter((item) => {
    if (selectedCategory && String(item.category_id) !== String(selectedCategory)) return false
    if (dietaryFilter && item.dietary_type !== dietaryFilter) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      const matchesBasic = (item.basicItems || []).some((b) => b.toLowerCase().includes(q))
      if (!item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q) && !matchesBasic) {
        return false
      }
    }
    return true
  })

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-gold-700">Buji&apos;s Kitchen Menu</span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-forest-900 mt-1">
            Daily Lunch Boxes
          </h1>
          <p className="text-sm text-forest-800/75 mt-1">
            Veg Lunch Box starts from ₹150 • Non-Veg Lunch Box starts from ₹200 • Lunch Delivery: {business.lunchTimings} • Dinner: {business.dinnerTimings}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <span className="inline-flex items-center rounded-full bg-gold-500/20 border border-gold-500/50 px-4 py-1.5 text-xs font-bold text-forest-900">
            Lunch Delivery: {business.lunchTimings}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-cream-300 bg-white p-4 shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-forest-700/60 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search Veg, Non-Veg, rice, dal, curry..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-full border border-cream-300 bg-cream-50 pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-forest-700"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: '', label: 'All Diets' },
            { value: 'veg', label: 'Veg Only' },
            { value: 'non_veg', label: 'Non-Veg' },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => setDietaryFilter(opt.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                dietaryFilter === opt.value
                  ? 'bg-forest-800 text-gold-200 border-forest-800'
                  : 'bg-cream-50 text-forest-800 border-cream-300 hover:border-gold-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="rounded-full border border-cream-300 bg-cream-50 px-3.5 py-2 text-xs font-semibold text-forest-900"
        >
          <option value="">All Categories</option>
          {FOOD_CATEGORIES.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Menu Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-cream-300 bg-white p-10 text-center text-forest-800/75">
          No lunch boxes matched your filter. Try clearing the search or category filter.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 max-w-4xl mx-auto">
          {filteredItems.map((item) => (
            <FoodCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* Daily Menu Variance Policy & Subscriptions */}
      <div className="rounded-3xl border border-cream-300 bg-white p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <UtensilsCrossed className="h-7 w-7 text-gold-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-xl font-bold text-forest-900">
              Daily Menu Policy &amp; Subscriptions
            </h2>
            <p className="text-sm text-forest-800/75 mt-1 leading-relaxed">
              The daily menu may vary and is decided by {business.businessName}. Looking for Weekly (Veg ₹1,050 / Non-Veg ₹1,400) or Monthly (Veg ₹4,500 / Non-Veg ₹6,000) subscriptions, travelling packs, or party catering? Enquire on WhatsApp.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/subscriptions"
            className="rounded-full bg-forest-800 hover:bg-forest-900 px-5 py-2.5 text-xs font-bold text-gold-200 transition"
          >
            View Subscriptions
          </Link>
          <a
            href={whatsappUrl("Hello Buji's Lunch Box! What is on today's lunch box menu?")}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 hover:bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white transition"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Ask Today&apos;s Menu on WhatsApp
          </a>
        </div>
      </div>
    </div>
  )
}
