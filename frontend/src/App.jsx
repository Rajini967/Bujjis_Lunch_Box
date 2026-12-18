import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import { AppProvider } from './context/AppContext'
import AccountPage from './pages/AccountPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AdminLoginPage from './pages/AdminLoginPage'
import AuthPage from './pages/AuthPage'
import CartCheckoutPage from './pages/CartCheckoutPage'
import CateringPage from './pages/CateringPage'
import ContactPage from './pages/ContactPage'
import HomePage from './pages/HomePage'
import MenuPage from './pages/MenuPage'
import SubscriptionsPage from './pages/SubscriptionsPage'

function AppShell() {
  const location = useLocation()
  const isAdminDashboard = location.pathname === '/admin'

  if (isAdminDashboard) {
    return (
      <Routes>
        <Route path="/admin" element={<AdminDashboardPage />} />
      </Routes>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream-100 text-forest-950">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/cart" element={<CartCheckoutPage />} />
          <Route path="/subscriptions" element={<SubscriptionsPage />} />
          <Route path="/catering" element={<CateringPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AppProvider>
  )
}
