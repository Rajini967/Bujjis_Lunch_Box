import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PartyPopper,
  Search,
  Settings,
  ShieldCheck,
  Users,
  Utensils,
  X,
} from 'lucide-react'
import { api } from '../api/client'
import AdminCateringPanel from '../components/admin/AdminCateringPanel'
import AdminCustomersPanel from '../components/admin/AdminCustomersPanel'
import AdminMenuPanel from '../components/admin/AdminMenuPanel'
import AdminOrdersPanel from '../components/admin/AdminOrdersPanel'
import AdminOverviewPanel from '../components/admin/AdminOverviewPanel'
import AdminSettingsSecurityPanel from '../components/admin/AdminSettingsSecurityPanel'
import AdminSubscriptionsPanel from '../components/admin/AdminSubscriptionsPanel'
import { useApp } from '../context/AppContext'

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'menu', label: 'Daily Menu', icon: Utensils },
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'subscriptions', label: 'Subscriptions', icon: CalendarDays },
  { id: 'catering', label: 'Catering', icon: PartyPopper },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'settings', label: 'Business Settings', icon: Settings },
]

export default function AdminDashboardPage() {
  const { admin, authLoading, logoutAdmin, settings } = useApp()
  const navigate = useNavigate()

  const [tab, setTab] = useState('overview')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const [notifications, setNotifications] = useState({ count: 0, items: [] })
  const [notifOpen, setNotifOpen] = useState(false)

  useEffect(() => {
    if (!authLoading && !admin) {
      navigate('/admin/login')
    }
  }, [admin, authLoading, navigate])

  const loadNotifications = async () => {
    try {
      const { data } = await api.get('/api/admin/notifications')
      // Keep only alerts relevant to the 7 core admin modules
      const allowedTabs = new Set(['orders', 'subscriptions', 'catering'])
      const filtered = (data.items || [])
        .map((n) => ({
          ...n,
          target_tab: n.target_tab === 'finance' ? 'orders' : n.target_tab,
        }))
        .filter((n) => allowedTabs.has(n.target_tab))
      setNotifications({ count: filtered.length, items: filtered })
    } catch {
      // ignore transient errors
    }
  }

  useEffect(() => {
    if (admin) {
      loadNotifications()
    }
  }, [admin, tab])

  if (authLoading || !admin) return null

  const activeNav = NAV_ITEMS.find((n) => n.id === tab) || NAV_ITEMS[0]

  const handleGlobalSearchKeyDown = (e) => {
    if (e.key === 'Enter' && globalSearch.trim()) {
      if (tab !== 'orders' && tab !== 'customers') {
        setTab('orders')
      }
    }
  }

  const SidebarContent = (
    <div className="flex h-full flex-col bg-forest-950 text-cream-100 border-r border-gold-500/20">
      <div className="flex items-center justify-between px-4 py-4 border-b border-gold-500/20">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={settings.logo_url || '/logo.png'}
            alt="Logo"
            className="h-10 w-10 shrink-0 rounded-full bg-white p-0.5 object-contain border border-gold-500"
          />
          {!collapsed && (
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-gold-300 truncate">
                {settings.business_name || "Buji's Lunch Box"}
              </p>
              <p className="text-[10px] text-cream-200/70 uppercase tracking-wider">Admin Panel</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex rounded-lg p-1 text-gold-300 hover:bg-forest-800"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1 text-gold-300"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id)
                setMobileOpen(false)
              }}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                isActive
                  ? 'bg-gold-500 text-forest-950 shadow-gold'
                  : 'text-cream-200/85 hover:bg-forest-900 hover:text-gold-300'
              }`}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          )
        })}
      </nav>

      <div className="border-t border-gold-500/20 p-3 space-y-2">
        <Link
          to="/"
          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-gold-200 hover:bg-forest-900"
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          {!collapsed && <span>View Website</span>}
        </Link>
        <button
          type="button"
          onClick={() => {
            logoutAdmin()
            navigate('/admin/login')
          }}
          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-950/50"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-cream-100 text-forest-950">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block shrink-0 transition-all duration-200 ${collapsed ? 'w-20' : 'w-60'}`}>
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 h-full">{SidebarContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-cream-300 bg-white/95 backdrop-blur-md px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-lg border border-cream-300 p-2 text-forest-900"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="font-display text-xl font-bold text-forest-900">{activeNav.label}</h1>
                <p className="text-[11px] text-forest-700 hidden sm:block">
                  {settings.business_name || "Buji's Lunch Box"} • Cash on Delivery Only
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative hidden md:block">
                <Search className="h-3.5 w-3.5 text-forest-700/60 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search orders or customers..."
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  onKeyDown={handleGlobalSearchKeyDown}
                  className="w-56 rounded-full border border-cream-300 bg-cream-50 pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-forest-700"
                />
              </div>

              {/* Notifications Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    loadNotifications()
                    setNotifOpen((o) => !o)
                  }}
                  className="relative rounded-full border border-cream-300 bg-cream-50 p-2 text-forest-900 hover:border-gold-500"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {notifications.count > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                      {notifications.count}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-cream-300 bg-white p-4 shadow-xl z-50 space-y-2">
                    <div className="flex items-center justify-between border-b border-cream-200 pb-2">
                      <span className="text-xs font-bold uppercase text-forest-900">
                        Updates ({notifications.count})
                      </span>
                      <button type="button" onClick={() => setNotifOpen(false)} className="text-xs text-stone-500">
                        Close
                      </button>
                    </div>
                    {notifications.items.length === 0 ? (
                      <p className="text-xs text-forest-700 py-4 text-center">No new notifications.</p>
                    ) : (
                      <div className="max-h-72 overflow-y-auto space-y-2">
                        {notifications.items.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setTab(n.target_tab)
                              setNotifOpen(false)
                            }}
                            className="w-full text-left rounded-xl border border-cream-200 bg-cream-50 p-2.5 hover:border-gold-400 transition"
                          >
                            <p className="text-xs font-bold text-forest-900">{n.title}</p>
                            <p className="text-[11px] text-forest-800/75 mt-0.5">{n.message}</p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Admin Profile Pill */}
              <div className="flex items-center gap-2 rounded-full border border-cream-300 bg-forest-900 px-3 py-1.5 text-xs text-gold-200">
                <ShieldCheck className="h-3.5 w-3.5 text-gold-400" />
                <span className="font-semibold hidden md:inline">{admin.full_name}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {tab === 'overview' && <AdminOverviewPanel onNavigateTab={setTab} />}
          {tab === 'menu' && <AdminMenuPanel />}
          {tab === 'orders' && <AdminOrdersPanel globalSearch={globalSearch} />}
          {tab === 'subscriptions' && <AdminSubscriptionsPanel />}
          {tab === 'catering' && <AdminCateringPanel />}
          {tab === 'customers' && <AdminCustomersPanel globalSearch={globalSearch} />}
          {tab === 'settings' && <AdminSettingsSecurityPanel />}
        </main>
      </div>
    </div>
  )
}
