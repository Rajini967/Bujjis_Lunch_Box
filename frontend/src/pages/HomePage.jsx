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
  Truck,
  Users,
} from 'lucide-react'
import FoodCard from '../components/FoodCard'
import { useApp } from '../context/AppContext'
import { FOOD_ITEMS, SUBSCRIPTION_PLANS } from '../data/foodItems'
import { parsePhoneEntries } from '../utils/whatsapp'

const LOGO_PILLARS = [
  {
    icon: Leaf,
    title: 'Fresh Ingredients',
    detail: 'Homestyle meals cooked daily using fresh ingredients with authentic home-style taste.',
  },
  {
    icon: ShieldCheck,
    title: 'Hygienic Preparation',
    detail: 'Prepared hygienically with separate Vegetarian and Non-Vegetarian meal options.',
  },
  {
    icon: Truck,
    title: 'On-Time Lunch Delivery',
    detail: 'Reliable lunch box delivery every day between 12:00 PM and 1:00 PM.',
  },
]

export default function HomePage() {
  const { business, whatsappUrl } = useApp()
  const phones = parsePhoneEntries(business.phone)

  const dailyBoxes = FOOD_ITEMS.filter((i) => i.availability)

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
                {business.tagline}
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.35rem] xl:text-[2.85rem] font-bold leading-tight text-white">
                <span className="sm:whitespace-nowrap">
                  Fresh Homestyle <span className="text-gold-400">Lunch Boxes</span>
                </span>
                <br className="hidden sm:block" />{' '}
                <span className="sm:whitespace-nowrap">&amp; Meal Subscriptions</span>
              </h1>

              <p className="text-base sm:text-lg text-cream-200/85 max-w-2xl leading-relaxed">
                Veg Lunch Box starts from ₹150 and Non-Veg Lunch Box starts from ₹200, plus Weekly &amp; Monthly lunch plans, travelling food packages, and catering — prepared fresh with love and delivered between {business.lunchTimings}.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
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
                  { icon: ShieldCheck, label: 'Hygienic Preparation' },
                  { icon: Heart, label: 'Made With Love' },
                  { icon: Truck, label: 'On Time Delivery' },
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
                      <p className="font-display text-lg font-bold text-gold-300">Home of Fresh Meals</p>
                      <p className="text-xs text-cream-200/80 mt-0.5">
                        Lunch Delivery: {business.lunchTimings} • Cash on Delivery
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Confirmed Daily Lunch Boxes */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-gold-700">
              Veg Starts ₹150 • Non-Veg Starts ₹200
            </span>
            <h2 className="font-display text-3xl font-bold text-forest-900 mt-1">
              Daily Veg &amp; Non-Veg Lunch Boxes
            </h2>
            <p className="text-xs text-forest-800/75 mt-1">
              The daily menu may vary and is decided by {business.businessName}.
            </p>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-800 hover:text-gold-700"
          >
            View Menu &amp; Options <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 max-w-4xl mx-auto">
          {dailyBoxes.map((item) => (
            <FoodCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {/* Confirmed Subscription Plans */}
      <section className="bg-cream-200/60 border-y border-cream-300 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-gold-700">Lunch-Only Subscriptions</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-forest-900 mt-1">
              Weekly &amp; Monthly Subscriptions
            </h2>
            <p className="mt-2 text-sm text-forest-800/75">
              Lunch Delivery: {business.lunchTimings} • No Dinner Service. Monthly subscribers do not select individual food items — the daily menu may vary and is decided by {business.businessName}.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SUBSCRIPTION_PLANS.map((plan) => (
              <div
                key={plan.id}
                className="flex flex-col justify-between rounded-2xl border border-cream-300 bg-white p-6 shadow-sm hover:border-gold-500 hover:shadow-gold transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-forest-100 text-forest-900 px-3 py-0.5 text-[11px] font-bold uppercase">
                      {plan.duration_type} • {plan.duration_days}d
                    </span>
                    <span className="text-xs font-semibold uppercase text-gold-700">
                      {plan.dietLabel}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-forest-900 mt-3">{plan.name}</h3>
                  <p className="mt-2 text-xs text-forest-800/75 leading-relaxed">{plan.description}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-cream-200 flex items-center justify-between gap-2">
                  <p className="text-2xl font-bold text-forest-900">₹{Number(plan.price).toLocaleString('en-IN')}</p>
                  <Link
                    to={`/subscriptions?plan=${plan.id}`}
                    className="rounded-full bg-forest-800 hover:bg-forest-900 px-4 py-2 text-xs font-bold text-gold-200 transition"
                  >
                    Subscribe Now
                  </Link>
                </div>
              </div>
            ))}
          </div>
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
                Small and large group party catering, corporate and office catering, festival special packages, and travel food packages — enquire on WhatsApp for menu details and custom quotations.
              </p>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <div className="flex items-start gap-2.5 rounded-xl bg-forest-900/70 p-3.5 border border-gold-500/20">
                  <Users className="h-5 w-5 text-gold-400 shrink-0" />
                  <div>
                    <p className="font-bold text-gold-200">Small &amp; Large Catering</p>
                    <p className="text-xs text-cream-200/75 mt-0.5">Party celebrations &amp; corporate office events</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl bg-forest-900/70 p-3.5 border border-gold-500/20">
                  <Package className="h-5 w-5 text-gold-400 shrink-0" />
                  <div>
                    <p className="font-bold text-gold-200">Festival &amp; Travel Boxes</p>
                    <p className="text-xs text-cream-200/75 mt-0.5">Custom festival &amp; journey packs via WhatsApp</p>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/catering"
                  className="inline-flex items-center gap-2 rounded-full bg-gold-500 hover:bg-gold-400 px-6 py-3 text-sm font-bold text-forest-950 transition"
                >
                  Request Catering Enquiry <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/travelling"
                  className="inline-flex items-center gap-2 rounded-full border border-gold-400/50 px-5 py-3 text-sm font-semibold text-gold-200 hover:bg-forest-800 transition"
                >
                  Explore Travelling Packages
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

      {/* Brand Pillars (Directly from Logo & Confirmed Operations) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="text-center mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-gold-700">Taste Like Home</span>
          <h2 className="font-display text-3xl font-bold text-forest-900 mt-1">Our Kitchen Promise</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {LOGO_PILLARS.map((item) => (
            <div key={item.title} className="rounded-2xl border border-cream-300 bg-white p-6 shadow-sm space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-forest-50 border border-gold-400/40">
                <item.icon className="h-5 w-5 text-forest-800" />
              </div>
              <h3 className="font-display text-xl font-bold text-forest-900">{item.title}</h3>
              <p className="text-sm text-forest-800/80 leading-relaxed">{item.detail}</p>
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
              <p className="text-sm text-cream-200/80 flex flex-wrap items-center gap-2 mt-0.5">
                <Clock className="h-4 w-4 text-gold-400 shrink-0" />
                <span>{business.serviceHours}</span>
                <span>•</span>
                <span>
                  Call{' '}
                  {phones.map((p, idx) => (
                    <span key={p.display}>
                      {idx > 0 ? ', ' : ''}
                      <a href={p.href} className="hover:text-gold-300 underline-offset-2 hover:underline">
                        {p.display}
                      </a>
                    </span>
                  ))}
                </span>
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
