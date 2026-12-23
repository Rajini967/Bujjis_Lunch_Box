import { BUSINESS_CONFIG } from '../config/business'

export function getPrimaryWhatsAppDigits() {
  const first = (BUSINESS_CONFIG.whatsappNumber || '').split(',')[0] || ''
  return first.replace(/[^0-9]/g, '')
}

export function buildWhatsAppLink(message) {
  const num = getPrimaryWhatsAppDigits()
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`
}

export function parsePhoneEntries(phoneStr = BUSINESS_CONFIG.phone) {
  return String(phoneStr || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((display) => ({
      display,
      href: `tel:${display.replace(/[^0-9+]/g, '')}`,
    }))
}

export function generateDemoRef(prefix = 'BLB') {
  const d = new Date()
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase()
  return `${prefix}-${ymd}-${rand}`
}

export function buildOrderWhatsAppMessage({
  orderRef,
  customerName,
  phone,
  address,
  landmark,
  customerNotes,
  items,
  subtotal,
  totalAmount,
}) {
  const itemLines = items
    .map(
      (ci, idx) =>
        `${idx + 1}. ${ci.name} x ${ci.quantity} @ ₹${Number(ci.price).toFixed(2)} (starts from) = ₹${(Number(ci.price) * ci.quantity).toFixed(2)}`
    )
    .join('\n')

  return [
    `*${BUSINESS_CONFIG.businessName} — New COD Order*`,
    `Order Reference (Demo): ${orderRef}`,
    `Delivery Timing: Lunch (${BUSINESS_CONFIG.lunchTimings})`,
    '',
    '*Customer Details*',
    `Name: ${customerName}`,
    `Phone: ${phone}`,
    `Delivery Address: ${address}`,
    landmark ? `Landmark: ${landmark}` : null,
    '',
    '*Selected Items*',
    itemLines,
    '',
    '*Bill Summary*',
    `Items Total: ₹${Number(subtotal).toFixed(2)}`,
    'Delivery Charges: Confirmed with kitchen on WhatsApp',
    `Estimated Total (COD): ₹${Number(totalAmount).toFixed(2)}`,
    'Payment Method: Cash on Delivery (COD)',
    'Menu Note: Daily menu may vary and is decided by Buji\'s Lunch Box.',
    customerNotes ? `Instructions: ${customerNotes}` : null,
  ]
    .filter((line) => line !== null)
    .join('\n')
}

export function buildSubscriptionWhatsAppMessage({
  enquiryRef,
  plan,
  startDate,
  customerName,
  phone,
  address,
  notes,
}) {
  return [
    `*${BUSINESS_CONFIG.businessName} — Subscription Enquiry*`,
    `Enquiry Reference (Demo): ${enquiryRef}`,
    `Plan: ${plan.name}`,
    `Duration: ${plan.duration_type === 'monthly' ? 'Monthly (30 Days)' : 'Weekly (7 Days)'}`,
    `Meal Option: ${plan.dietLabel} • Lunch Only (${BUSINESS_CONFIG.lunchTimings})`,
    `Plan Price: ₹${Number(plan.price).toLocaleString('en-IN')}`,
    `Preferred Start Date: ${startDate}`,
    "Menu Policy: Subscribers do not select individual food items; the daily menu may vary and is decided by Buji's Lunch Box.",
    'Payment Method: Cash on Delivery (upon business confirmation)',
    '',
    '*Customer Details*',
    `Name: ${customerName}`,
    `Phone: ${phone}`,
    `Delivery Address: ${address}`,
    notes ? `Notes: ${notes}` : null,
  ]
    .filter((line) => line !== null)
    .join('\n')
}

export function buildCateringWhatsAppMessage({
  enquiryRef,
  customerName,
  phone,
  email,
  eventType,
  groupSizeCategory,
  eventDate,
  guestCount,
  dietaryPreference,
  deliveryLocation,
  additionalRequirements,
}) {
  const dietLabel =
    dietaryPreference === 'veg' ? 'Pure Veg Only' : dietaryPreference === 'non_veg' ? 'Non-Veg Only' : 'Both Veg & Non-Veg'

  return [
    `*${BUSINESS_CONFIG.businessName} — Catering Enquiry*`,
    `Enquiry Reference (Demo): ${enquiryRef}`,
    `Customer Name: ${customerName}`,
    `Phone: ${phone}`,
    email ? `Email: ${email}` : null,
    `Event Type: ${eventType} (${groupSizeCategory})`,
    `Event Date: ${eventDate}`,
    `Number of Guests: ${guestCount}`,
    `Dietary Preference: ${dietLabel}`,
    `Event Location: ${deliveryLocation}`,
    additionalRequirements ? `Food & Setup Requirements: ${additionalRequirements}` : null,
  ]
    .filter((line) => line !== null)
    .join('\n')
}

export function buildTravellingWhatsAppMessage({
  enquiryRef,
  customerName,
  phone,
  enquiryCategory,
  dietaryPreference,
  travelDate,
  quantityOrGroupSize,
  pickupLocation,
  requirements,
}) {
  const dietLabel =
    dietaryPreference === 'veg' ? 'Veg Only' : dietaryPreference === 'non_veg' ? 'Non-Veg Only' : 'Both Veg & Non-Veg'

  return [
    `*${BUSINESS_CONFIG.businessName} — Travelling Food & Meal Pass Enquiry*`,
    `Enquiry Reference (Demo): ${enquiryRef}`,
    `Enquiry Type: ${enquiryCategory}`,
    `Customer Name: ${customerName}`,
    `Phone: ${phone}`,
    `Meal Preference: ${dietLabel}`,
    travelDate ? `Travel Date: ${travelDate}` : null,
    quantityOrGroupSize ? `Travellers / Box Quantity: ${quantityOrGroupSize}` : null,
    `Boarding / Delivery Location: ${pickupLocation}`,
    'Payment Method: Cash on Delivery (COD)',
    requirements ? `Additional Details: ${requirements}` : null,
  ]
    .filter((line) => line !== null)
    .join('\n')
}

export function buildQuickItemWhatsAppMessage(item) {
  const basicList = Array.isArray(item.basicItems) && item.basicItems.length > 0
    ? item.basicItems.join(', ')
    : null

  return [
    `*${BUSINESS_CONFIG.businessName} — Daily Lunch Box Order (COD)*`,
    `Item: ${item.name} (${item.food_type})`,
    `Price: ${item.pricePrefix || ''}₹${Number(item.price).toFixed(0)}`,
    basicList ? `Basic Meal Items: ${basicList}` : null,
    `Delivery Timing: Lunch (${BUSINESS_CONFIG.lunchTimings})`,
    'Payment Method: Cash on Delivery (COD)',
    "Note: Daily menu may vary and is decided by Buji's Lunch Box.",
    '',
    'Quantity: 1',
    'Delivery Address: ',
  ]
    .filter((line) => line !== null)
    .join('\n')
}

export function buildContactWhatsAppMessage({ name, phone, email, subject, message }) {
  return [
    `*${BUSINESS_CONFIG.businessName} — Customer Message*`,
    `Name: ${name}`,
    `Phone: ${phone}`,
    email ? `Email: ${email}` : null,
    subject ? `Subject: ${subject}` : null,
    `Message: ${message}`,
  ]
    .filter((line) => line !== null)
    .join('\n')
}
