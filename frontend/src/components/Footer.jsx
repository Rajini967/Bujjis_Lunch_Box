import { Link } from 'react-router-dom'
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { resolveImageUrl } from '../api/client'

export default function Footer() {
  const { settings, whatsappUrl } = useApp()

  return (
    <footer className="bg-forest-950 text-cream-200 border-t border-gold-500/30">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-gold-500 bg-white p-0.5">
                <img
                  src={resolveImageUrl(settings.logo_url || '/logo.png')}
                  alt="Buji's Lunch Box"
                  className="h-full w-full object-contain rounded-full"
                />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-gold-300">
                  {settings.business_name || "Buji's Lunch Box"}
                </h3>
                <p className="text-xs text-gold-200/80">Home of Fresh Meals • Taste Like Home</p>
              </div>
            </div>
            <p className="mt-4 text-sm text-cream-200/75 leading-relaxed">
              Fresh ingredients, hygienic preparation, made with love, and delivered on time — daily Veg &amp; Non-Veg lunch boxes, subscriptions, and catering.
            </p>
          </div>

          <div>
            <h4 className="font-display text-base font-bold text-gold-300 mb-3">Quick Links</h4>
            <ul className="space-y-2 text-sm text-cream-200/80">
              <li><Link to="/menu" className="hover:text-gold-300 transition">Daily Menu &amp; Ordering</Link></li>
              <li><Link to="/subscriptions" className="hover:text-gold-300 transition">Weekly &amp; Monthly Subscriptions</Link></li>
              <li><Link to="/catering" className="hover:text-gold-300 transition">Party &amp; Corporate Catering</Link></li>
              <li><Link to="/account" className="hover:text-gold-300 transition">My Orders &amp; Tracking</Link></li>
              <li><Link to="/contact" className="hover:text-gold-300 transition">Contact &amp; Location</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-base font-bold text-gold-300 mb-3">Our Services</h4>
            <ul className="space-y-2 text-sm text-cream-200/80">
              <li>Daily Veg &amp; Non-Veg Lunch Boxes</li>
              <li>Lunch-Only, Dinner-Only &amp; Combo Plans</li>
              <li>Corporate &amp; Office Catering</li>
              <li>Festival Special Food Packages</li>
              <li>Spill-Proof Travel Food Boxes</li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-base font-bold text-gold-300 mb-3">Reach Us</h4>
            <div className="space-y-2.5 text-sm text-cream-200/85">
              <p className="flex items-start gap-2">
                <Phone className="h-4 w-4 text-gold-400 shrink-0 mt-0.5" />
                <span>{settings.phone || '+91 98765 43210'}</span>
              </p>
              <p className="flex items-start gap-2">
                <Mail className="h-4 w-4 text-gold-400 shrink-0 mt-0.5" />
                <span>{settings.email || 'hello@bujislunchbox.com'}</span>
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-gold-400 shrink-0 mt-0.5" />
                <span>{settings.address || 'Hyderabad, Telangana'}</span>
              </p>
              <a
                href={whatsappUrl()}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-gold-500/20 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-cream-200/60">
          <p>&copy; {new Date().getFullYear()} {settings.business_name || "Buji's Lunch Box"}. All rights reserved.</p>
          <p>{settings.service_hours || 'Mon – Sun: Lunch & Dinner Home Delivery'}</p>
        </div>
      </div>
    </footer>
  )
}
