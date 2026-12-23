# Buji's Lunch Box — Static Frontend Website

A static, frontend-only customer website for **Buji's Lunch Box** built with React 18, Vite, React Router, and Tailwind CSS, ready for direct deployment on **Vercel** with zero backend server or database required.

## Key Features
- **Customer Storefront**: Home, Daily Menu (Veg & Non-Veg + Lunch/Dinner + Festival/Travel filters), Cart & Checkout (`/cart`, `/checkout`), Weekly & Monthly Subscriptions (`/subscriptions`), Catering Enquiries (`/catering`), and Contact (`/contact`).
- **LocalStorage Shopping Cart**: Add/increase/decrease/remove items with subtotal, configurable delivery fee (`deliveryCharge`, `freeDeliveryThreshold`), and browser-refresh persistence.
- **Cash on Delivery (COD) WhatsApp Ordering**: Generates complete formatted WhatsApp order, subscription enquiry, catering enquiry, and contact messages. Orders and enquiries are sent manually by the customer in WhatsApp.
- **Centralized Static Data & Config**:
  - Business phone, WhatsApp number, email, address, timings, and delivery pricing: [`frontend/src/config/business.js`](frontend/src/config/business.js)
  - Menu catalog, categories, subscription plans, and weekly tiffin schedule: [`frontend/src/data/foodItems.js`](frontend/src/data/foodItems.js)

## Local Development
```bash
cd frontend
npm install
npm run dev
```

## Production Build
```bash
cd frontend
npm run build
```

## Vercel Deployment
1. Update placeholder phone, WhatsApp number, email, and kitchen address in `frontend/src/config/business.js`.
2. Deploy with Vercel CLI or Git integration using:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. SPA fallback routing for direct refreshes (`/menu`, `/cart`, `/checkout`, `/subscriptions`, `/catering`, `/contact`) is configured in `frontend/vercel.json`.
