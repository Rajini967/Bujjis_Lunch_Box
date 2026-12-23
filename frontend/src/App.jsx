import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import { AppProvider } from './context/AppContext'
import CartCheckoutPage from './pages/CartCheckoutPage'
import CateringPage from './pages/CateringPage'
import ContactPage from './pages/ContactPage'
import HomePage from './pages/HomePage'
import MenuPage from './pages/MenuPage'
import SubscriptionsPage from './pages/SubscriptionsPage'
import TravellingPage from './pages/TravellingPage'

function ScrollToTop() {
  const { pathname, search, key } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname, search, key])

  return null
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="flex min-h-screen flex-col bg-cream-100 text-forest-950">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/menu" element={<MenuPage />} />
              <Route path="/cart" element={<CartCheckoutPage />} />
              <Route path="/checkout" element={<CartCheckoutPage />} />
              <Route path="/subscriptions" element={<SubscriptionsPage />} />
              <Route path="/catering" element={<CateringPage />} />
              <Route path="/travelling" element={<TravellingPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AppProvider>
  )
}
