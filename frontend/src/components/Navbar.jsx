import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, MessageCircle, ShieldCheck, ShoppingBag, User, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { resolveImageUrl } from '../api/client'

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/menu', label: 'Daily Menu' },
  { to: '/subscriptions', label: 'Subscriptions' },
  { to: '/catering', label: 'Catering' },
  { to: '/contact', label: 'Contact' },
]

export default function Navbar() {
  const { user, admin, cartCount, settings, whatsappUrl } = useApp()
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-gold-500/25 bg-forest-950/95 text-cream-100 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="h-12 w-12 overflow-hidden rounded-full border-2 border-gold-500 bg-white p-0.5 shadow-gold transition-transform group-hover:scale-105">
            <img
              src={resolveImageUrl(settings.logo_url || '/logo.png')}
              alt="Buji's Lunch Box Logo"
              className="h-full w-full object-contain rounded-full"
            />
          </div>
          <div>
            <p className="font-display text-lg font-bold tracking-wide text-gold-300 leading-tight">
              {settings.business_name || "Buji's Lunch Box"}
            </p>
            <p className="text-[11px] text-cream-200/80 tracking-wider uppercase">
              Taste Like Home
            </p>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-6">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive ? 'text-gold-400' : 'text-cream-100/85 hover:text-gold-300'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <a
            href={whatsappUrl()}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/50 bg-emerald-900/40 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-800/60 transition"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </a>

          <Link
            to="/cart"
            className="relative inline-flex items-center gap-1.5 rounded-full bg-gold-500 hover:bg-gold-400 px-4 py-1.5 text-xs font-bold text-forest-950 transition shadow-gold"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Cart
            {cartCount > 0 && (
              <span className="ml-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-forest-950 px-1.5 text-[11px] font-bold text-gold-300">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <Link
              to="/account"
              className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/40 px-3.5 py-1.5 text-xs font-semibold text-gold-200 hover:bg-forest-800 transition"
            >
              <User className="h-3.5 w-3.5" />
              {user.full_name.split(' ')[0]}
            </Link>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/40 px-3.5 py-1.5 text-xs font-semibold text-gold-200 hover:bg-forest-800 transition"
            >
              <User className="h-3.5 w-3.5" />
              Sign In
            </Link>
          )}

          <Link
            to={admin ? '/admin' : '/admin/login'}
            title="Admin Portal"
            className="inline-flex items-center gap-1 rounded-full border border-cream-200/20 px-2.5 py-1.5 text-xs text-cream-200/75 hover:text-gold-300 hover:border-gold-500/40 transition"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin
          </Link>
        </div>

        <div className="flex lg:hidden items-center gap-2">
          <Link
            to="/cart"
            className="relative inline-flex items-center rounded-full bg-gold-500 p-2 text-forest-950"
            aria-label="Cart"
          >
            <ShoppingBag className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-forest-950 text-[10px] font-bold text-gold-300 border border-gold-500">
                {cartCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="rounded-lg border border-gold-500/30 p-2 text-gold-200"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-gold-500/20 bg-forest-950 px-4 py-4 space-y-2">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-forest-800 text-gold-300' : 'text-cream-100 hover:bg-forest-900'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <div className="pt-2 border-t border-gold-500/15 flex flex-wrap gap-2">
            <Link
              to={user ? '/account' : '/auth'}
              onClick={() => setOpen(false)}
              className="flex-1 text-center rounded-full bg-gold-500 px-4 py-2 text-xs font-bold text-forest-950"
            >
              {user ? 'My Account' : 'Customer Login'}
            </Link>
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noreferrer"
              className="flex-1 text-center rounded-full border border-emerald-500/50 px-4 py-2 text-xs font-semibold text-emerald-200"
            >
              WhatsApp
            </a>
            <Link
              to={admin ? '/admin' : '/admin/login'}
              onClick={() => setOpen(false)}
              className="w-full text-center rounded-full border border-gold-500/30 px-4 py-2 text-xs text-gold-200"
            >
              Admin Dashboard
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}
