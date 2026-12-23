import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, MessageCircle, X } from 'lucide-react'
import { resolveImageUrl } from '../config/business'
import { useApp } from '../context/AppContext'

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/menu', label: 'Daily Menu' },
  { to: '/subscriptions', label: 'Subscriptions' },
  { to: '/catering', label: 'Catering' },
  { to: '/travelling', label: 'Travelling' },
  { to: '/contact', label: 'Contact' },
]

export default function Navbar() {
  const { business, whatsappUrl } = useApp()
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-gold-500/25 bg-forest-950/95 text-cream-100 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="h-12 w-12 overflow-hidden rounded-full border-2 border-gold-500 bg-white p-0.5 shadow-gold transition-transform group-hover:scale-105">
            <img
              src={resolveImageUrl(business.logoUrl || '/logo.png')}
              alt="Buji's Lunch Box Logo"
              className="h-full w-full object-contain rounded-full"
            />
          </div>
          <div>
            <p className="font-display text-lg font-bold tracking-wide text-gold-300 leading-tight">
              {business.businessName || "Buji's Lunch Box"}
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
        </div>

        <div className="flex lg:hidden items-center gap-2">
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
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noreferrer"
              className="flex-1 text-center rounded-full border border-emerald-500/50 px-4 py-2 text-xs font-semibold text-emerald-200"
            >
              WhatsApp
            </a>
          </div>
        </div>
      )}
    </header>
  )
}
