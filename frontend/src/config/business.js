// Centralized frontend business configuration for Buji's Lunch Box.
// Replace the placeholder phone, WhatsApp number, email, and address with your live business details before publishing.

export const BUSINESS_CONFIG = {
  businessName: "Buji's Lunch Box",
  tagline: 'Home of Fresh Meals • Taste Like Home',
  logoUrl: '/logo.png',

  // Confirmed contact details
  phone: '+91 9493680836, +91 8639847775',
  phoneHref: 'tel:+919493680836',
  whatsappNumber: '+919493680836,+918639847775',
  email: 'bujjislunchbox0319@gmail.com',
  address: 'Vijayawada',

  lunchTimings: '12:00 PM – 1:00 PM',
  dinnerAvailable: false,
  dinnerTimings: 'Not Available',
  serviceHours: 'Lunch Delivery: 12:00 PM – 1:00 PM • Dinner: Not Available',

  // Delivery charges are confirmed directly on WhatsApp unless specified
  deliveryCharge: 0,
  freeDeliveryThreshold: null,

  paymentMethodLabel: 'Cash on Delivery (COD Only)',
}

export function resolveImageUrl(url) {
  if (!url) return '/images/veg-lunch-box.png'
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/')) {
    return url
  }
  return `/${url}`
}
