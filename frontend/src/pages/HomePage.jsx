import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  ChefHat,
  Clock,
  Heart,
  Leaf,
  MessageCircle,
  Package,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Users,
} from 'lucide-react'
import { api } from '../api/client'
import FoodCard from '../components/FoodCard'
import { useApp } from '../context/AppContext'

const TESTIMONIALS = [
  {
    name: 'Priya & Karthik',
    role: 'Monthly Lunch + Dinner Subscribers',
    quote: 'Every tiffin feels like it came straight from a home kitchen. Never oily, always hot, and punctual to the minute.',
  },
  {
    name: 'Raghavendra Rao',
    role: 'Corporate Office Manager',
    quote: 'We ordered 120 lunch boxes for our quarterly townhall. Packaging, spice balance, and service were top-notch.',
  },
  {
    name: 'Meenakshi Iyer',
    role: 'Festival & Travel Box Customer',
    quote: 'Their spill-proof travel boxes lasted our whole overnight train journey fresh, and the festival feast box was divine.',
  },
]

export default function HomePage() {
  const { settings, whatsappUrl } = useApp()
  const [featuredItems, setFeaturedItems] = useState([])
  const [dailyMenus, setDailyMenus] = useState([])
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const [featRes, dailyRes, plansRes] = await Promise.all([
          api.get('/api/menu/items?featured=true&only_available=true'),
          api.get('/api/menu/daily'),
          api.get('/api/subscriptions/plans'),
        ])
        setFeaturedItems(featRes.data.slice(0, 4))
        setDailyMenus(dailyRes.data.slice(0, 4))
        setPlans(plansRes.data.slice(0, 4))
      } catch {
        // graceful fallback
      } finally {
        setLoading(false)
      }
    }
    loadHomeData()
  }, [])

  return (
    <div>
      {/* Hero Section */}
      <section className="brand-gradient relative overflow-hidden text-cream-100">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_top_right,#d4af37,transparent_55%)]" />
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20 relative">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-forest-900/80 px-4 py-1.5 text-xs font-semibold text-gold-300">
                <Sparkles className="h-3.5 w-3.5 text-gold-400" />
                {settings.tagline || 'Home of Fresh Meals • Taste Like Home'}
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-white">
                Fresh Homestyle{' '}
                <span className="text-gold-400">Lunch Boxes</span> &amp; Meal Subscriptions
              </h1>

              <p className="text-base sm:text-lg text-cream-200/85 max-w-2xl leading-relaxed">
                Wholesome daily Veg &amp; Non-Veg tiffins, flexible Weekly &amp; Monthly Lunch/Dinner plans, Festival &amp; Travel packages, and full-scale Party &amp; Corporate Catering — prepared hygienically with love and delivered on time.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/menu"
                  className="inline-flex items-center gap-2 rounded-full bg-gold-500 hover:bg-gold-400 px-7 py-3.5 text-sm font-bold text-forest-950 shadow-gold transition"
                >
                  Order Now
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/subscriptions"
                  className="inline-flex items-center gap-2 rounded-full border border-gold-400/60 bg-forest-900/70 hover:bg-forest-800 px-6 py-3.5 text-sm font-semibold text-gold-200 transition"
                >
                  <CalendarDays className="h-4 w-4" />
                  Explore Meal Plans
                </Link>
                <a
                  href={whatsappUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white transition"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp Order
                </a>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                {[
                  { icon: Leaf, label: 'Fresh Ingredients' },
                  { icon: ShieldCheck, label: 'Hygienic Kitchen' },
                  { icon: Heart, label: 'Made With Love' },
                  { icon: Truck, label: 'On-Time Delivery' },
                ].map((badge) => (
                  <div
                    key={badge.label}
                    className="flex items-center gap-2 rounded-xl border border-gold-500/20 bg-forest-900/60 px-3 py-2.5 text-xs font-medium text-cream-100"
                  >
                    <badge.icon className="h-4 w-4 text-gold-400 shrink-0" />
                    <span>{badge.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-md">
                <div className="overflow-hidden rounded-3xl border-2 border-gold-500/50 bg-forest-900 shadow-2xl">
                  <img
                    src="/images/veg-lunch-box.png"
                    alt="Buji's Fresh Homemade Lunch Box"
                    className="h-72 w-full object-cover"
                  />
                  <div className="p-5 flex items-center gap-4 bg-forest-950/95">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-gold-500 bg-white p-0.5">
                      <img src="/logo.png" alt="Buji's Lunch Box Logo" className="h-full w-full object-contain rounded-full" />
                    </div>
                    <div>
                      <p className="font-display text-lg font-bold text-gold-300">Today&apos;s Kitchen Promise</p>
                      <p className="text-xs text-cream-200/80 mt-0.5">
                        Zero preservatives • Freshly milled spices • Separate Veg &amp; Non-Veg cooking lines
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Food Items */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-gold-700">Customer Favourites</span>
            <h2 className="font-display text-3xl font-bold text-forest-900 mt-1">
              Featured Lunch &amp; Meal Boxes
            </h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-800 hover:text-gold-700"
          >
            View Full Menu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-80 rounded-2xl bg-cream-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredItems.map((item) => (
              <FoodCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* Daily Meal Highlights */}
      {dailyMenus.length > 0 && (
        <section className="bg-cream-200/70 border-y border-cream-300 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-forest-700">Prepared Fresh Today</span>
                <h2 className="font-display text-3xl font-bold text-forest-900 mt-1">
                  Today&apos;s Daily Meal Highlights
                </h2>
              </div>
              <Link
                to="/menu?tab=daily"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-800 hover:text-gold-700"
              >
                Order Today&apos;s Specials <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {dailyMenus.map((dm) => (
                <FoodCard key={dm.id} item={dm.food_item} specialPrice={dm.special_price} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Subscription Plans Preview */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-gold-700">Hassle-Free Daily Tiffins</span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-forest-900 mt-1">
            Weekly &amp; Monthly Subscriptions
          </h2>
          <p className="mt-2 text-sm text-forest-800/75">
            Choose Lunch Only, Dinner Only, or Lunch + Dinner. Our chef curates a balanced rotating menu every single day.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="flex flex-col justify-between rounded-2xl border border-cream-300 bg-white p-6 shadow-sm hover:border-gold-500 hover:shadow-gold transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-forest-100 text-forest-900 px-3 py-0.5 text-xs font-bold uppercase">
                    {plan.duration_type} • {plan.duration_days}d
                  </span>
                  <span className="text-xs font-semibold uppercase text-gold-700">
                    {plan.dietary_type.replace('_', '-')}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-forest-900 mt-3">{plan.name}</h3>
                <p className="mt-2 text-sm text-forest-800/75">{plan.description}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-cream-200 flex items-center justify-between">
                <p className="text-2xl font-bold text-forest-900">₹{Number(plan.price).toFixed(0)}</p>
                <Link
                  to="/subscriptions"
                  className="rounded-full bg-forest-800 hover:bg-forest-900 px-4 py-2 text-xs font-bold text-gold-200 transition"
                >
                  Subscribe
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/subscriptions"
            className="inline-flex items-center gap-2 rounded-full border-2 border-forest-800 px-6 py-2.5 text-sm font-bold text-forest-900 hover:bg-forest-800 hover:text-gold-200 transition"
          >
            Compare All Weekly &amp; Monthly Plans <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Catering & Special Packages */}
      <section className="brand-gradient text-cream-100 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-2 items-center">
            <div className="space-y-5">
              <span className="text-xs font-bold uppercase tracking-widest text-gold-400">Events, Travel &amp; Celebrations</span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
                Party, Corporate, Festival &amp; Travel Food Packages
              </h2>
              <p className="text-sm sm:text-base text-cream-200/85 leading-relaxed">
                Whether it&apos;s an intimate family gathering of 15, an office team lunch for 100, a grand celebration of 500+, or spill-proof travel tiffins — Buji&apos;s Lunch Box crafts customized menus with transparent quotations.
              </p>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <div className="flex items-start gap-2.5 rounded-xl bg-forest-900/70 p-3.5 border border-gold-500/20">
                  <Users className="h-5 w-5 text-gold-400 shrink-0" />
                  <div>
                    <p className="font-bold text-gold-200">Small &amp; Large Catering</p>
                    <p className="text-xs text-cream-200/75 mt-0.5">Birthdays, poojas, weddings &amp; corporate events</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl bg-forest-900/70 p-3.5 border border-gold-500/20">
                  <Package className="h-5 w-5 text-gold-400 shrink-0" />
                  <div>
                    <p className="font-bold text-gold-200">Festival &amp; Travel Boxes</p>
                    <p className="text-xs text-cream-200/75 mt-0.5">Leak-proof packs &amp; authentic festive sweets</p>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/catering"
                  className="inline-flex items-center gap-2 rounded-full bg-gold-500 hover:bg-gold-400 px-6 py-3 text-sm font-bold text-forest-950 transition"
                >
                  Request Catering Quote <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/menu?package=festival"
                  className="inline-flex items-center gap-2 rounded-full border border-gold-400/50 px-5 py-3 text-sm font-semibold text-gold-200 hover:bg-forest-800 transition"
                >
                  Browse Festival &amp; Travel Packs
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <img
                src="/images/catering-spread.png"
                alt="Buji's Catering Buffet"
                className="h-64 w-full rounded-2xl object-cover border border-gold-500/40 shadow-xl"
              />
              <img
                src="/images/festival-travel-box.png"
                alt="Festival & Travel Meal Box"
                className="h-64 w-full rounded-2xl object-cover border border-gold-500/40 shadow-xl mt-6"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="text-center mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-gold-700">Loved by Families &amp; Offices</span>
          <h2 className="font-display text-3xl font-bold text-forest-900 mt-1">Customer Testimonials</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="rounded-2xl border border-cream-300 bg-white p-6 shadow-sm">
              <div className="flex gap-1 text-gold-500 mb-3">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="text-sm text-forest-800/85 italic leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
              <div className="mt-4 pt-3 border-t border-cream-200">
                <p className="font-bold text-sm text-forest-900">{t.name}</p>
                <p className="text-xs text-forest-700/75">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Contact Strip */}
      <section className="bg-forest-900 text-cream-100 py-10 border-t border-gold-500/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <ChefHat className="h-10 w-10 text-gold-400 shrink-0" />
            <div>
              <h3 className="font-display text-2xl font-bold text-gold-300">Hungry for Real Homestyle Food?</h3>
              <p className="text-sm text-cream-200/80 flex items-center gap-2 mt-0.5">
                <Clock className="h-4 w-4 text-gold-400" />
                {settings.service_hours || 'Fresh Lunch & Dinner Delivered Daily'} • Call {settings.phone || '+91 98765 43210'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/menu"
              className="rounded-full bg-gold-500 hover:bg-gold-400 px-6 py-3 text-sm font-bold text-forest-950 transition"
            >
              Order Now
            </Link>
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Us
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
