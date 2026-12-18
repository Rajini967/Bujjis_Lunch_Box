import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Calendar, Search } from 'lucide-react'
import { api } from '../api/client'
import FoodCard from '../components/FoodCard'

export default function MenuPage() {
  const [searchParams] = useSearchParams()
  const initialTab = searchParams.get('tab') === 'daily' ? 'daily' : 'all'
  const initialPackage = searchParams.get('package') || ''

  const [tab, setTab] = useState(initialTab)
  const [categories, setCategories] = useState([])
  const [items, setItems] = useState([])
  const [dailyMenus, setDailyMenus] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('')
  const [dietaryFilter, setDietaryFilter] = useState('')
  const [packageFilter, setPackageFilter] = useState(initialPackage)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadMenu = async () => {
      setLoading(true)
      try {
        const [catRes, itemRes, dailyRes] = await Promise.all([
          api.get('/api/menu/categories'),
          api.get('/api/menu/items'),
          api.get('/api/menu/daily'),
        ])
        setCategories(catRes.data)
        setItems(itemRes.data)
        setDailyMenus(dailyRes.data)
      } finally {
        setLoading(false)
      }
    }
    loadMenu()
  }, [])

  const filteredItems = items.filter((item) => {
    if (selectedCategory && String(item.category_id) !== String(selectedCategory)) return false
    if (dietaryFilter && item.dietary_type !== dietaryFilter) return false
    if (packageFilter && item.package_tag !== packageFilter) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      if (!item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) return false
    }
    return true
  })

  const filteredDaily = dailyMenus.filter((dm) => {
    if (dietaryFilter && dm.food_item?.dietary_type !== dietaryFilter) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      if (!dm.food_item?.name.toLowerCase().includes(q)) return false
    }
    return true
  })

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-gold-700">Buji&apos;s Kitchen Menu</span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-forest-900 mt-1">
            Daily Lunch Boxes &amp; Special Packages
          </h1>
          <p className="text-sm text-forest-800/75 mt-1">
            Freshly cooked Veg, Non-Veg, Festival &amp; Travel meal boxes available for immediate delivery.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-cream-300 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              tab === 'all' ? 'bg-forest-800 text-gold-200' : 'text-forest-800 hover:bg-cream-100'
            }`}
          >
            All Menu Items
          </button>
          <button
            type="button"
            onClick={() => setTab('daily')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
              tab === 'daily' ? 'bg-forest-800 text-gold-200' : 'text-forest-800 hover:bg-cream-100'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            Today&apos;s Daily Menu ({dailyMenus.length})
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-cream-300 bg-white p-4 mb-8 shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-forest-700/60 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search biryani, paneer, lunch box..."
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

        {tab === 'all' && (
          <>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-full border border-cream-300 bg-cream-50 px-3.5 py-2 text-xs font-semibold text-forest-900"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={packageFilter}
              onChange={(e) => setPackageFilter(e.target.value)}
              className="rounded-full border border-cream-300 bg-cream-50 px-3.5 py-2 text-xs font-semibold text-forest-900"
            >
              <option value="">All Package Types</option>
              <option value="daily">Daily Boxes</option>
              <option value="festival">Festival Special</option>
              <option value="travel">Travel Packages</option>
              <option value="combo">Combos</option>
            </select>
          </>
        )}
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-cream-200 animate-pulse" />
          ))}
        </div>
      ) : tab === 'daily' ? (
        filteredDaily.length === 0 ? (
          <div className="rounded-2xl border border-cream-300 bg-white p-10 text-center text-forest-800/75">
            No items scheduled for today&apos;s daily filter yet. Check &ldquo;All Menu Items&rdquo; for full ordering!
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredDaily.map((dm) => (
              <FoodCard key={dm.id} item={dm.food_item} specialPrice={dm.special_price} />
            ))}
          </div>
        )
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-cream-300 bg-white p-10 text-center text-forest-800/75">
          No dishes matched your filter. Try clearing the search or category filter.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filteredItems.map((item) => (
            <FoodCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
