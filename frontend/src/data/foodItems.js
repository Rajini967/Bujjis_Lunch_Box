// Verified Buji's Lunch Box catalog & subscription plans:
// - Veg Lunch Box: Starts from ₹150
// - Non-Veg Lunch Box: Starts from ₹200
// - Weekly Veg Subscription: ₹1,050 | Weekly Non-Veg Subscription: ₹1,400
// - Monthly Veg Subscription: ₹4,500 | Monthly Non-Veg Subscription: ₹6,000
// Daily menu may vary and is decided by Buji's Lunch Box.

export const FOOD_CATEGORIES = [
  {
    id: 1,
    name: 'Veg Lunch Box',
    slug: 'veg-lunch-box',
    dietary_type: 'veg',
    description: "Starts from ₹150. Fresh homestyle vegetarian lunch delivered 12:00 PM – 1:00 PM.",
  },
  {
    id: 2,
    name: 'Non-Veg Lunch Box',
    slug: 'non-veg-lunch-box',
    dietary_type: 'non_veg',
    description: "Starts from ₹200. Fresh homestyle non-vegetarian lunch delivered 12:00 PM – 1:00 PM.",
  },
]

export const BASIC_MEAL_ITEMS = {
  veg: ['Rice', 'Dal', 'Sambar or Rasam', 'Veg Curry or Fry', 'Curd'],
  non_veg: ['Rice', 'Dal', 'Sambar or Rasam', 'Non-Veg Curry or Fry', 'Curd'],
}

export const FOOD_ITEMS = [
  {
    id: 1,
    category_id: 1,
    category: 'Veg Lunch Box',
    name: 'Veg Lunch Box',
    description:
      "Daily menu may vary and is decided by Buji's Lunch Box. Lunch delivery: 12:00 PM – 1:00 PM.",
    basicItems: BASIC_MEAL_ITEMS.veg,
    food_type: 'Veg',
    dietary_type: 'veg',
    meal_type: 'Lunch',
    pricePrefix: 'Starts from ',
    price: 150,
    image: '/images/veg-lunch-box.png',
    image_url: '/images/veg-lunch-box.png',
    availability: true,
    is_available: true,
    is_featured: true,
    is_daily_special: true,
    package_tag: 'daily',
  },
  {
    id: 2,
    category_id: 2,
    category: 'Non-Veg Lunch Box',
    name: 'Non-Veg Lunch Box',
    description:
      "Daily menu may vary and is decided by Buji's Lunch Box. Lunch delivery: 12:00 PM – 1:00 PM.",
    basicItems: BASIC_MEAL_ITEMS.non_veg,
    food_type: 'Non-Veg',
    dietary_type: 'non_veg',
    meal_type: 'Lunch',
    pricePrefix: 'Starts from ',
    price: 200,
    image: '/images/nonveg-lunch-box.png',
    image_url: '/images/nonveg-lunch-box.png',
    availability: true,
    is_available: true,
    is_featured: true,
    is_daily_special: true,
    package_tag: 'daily',
  },
]

export const SUBSCRIPTION_PLANS = [
  {
    id: 1,
    name: 'Weekly Veg Subscription',
    duration_type: 'weekly',
    duration_days: 7,
    meal_type: 'lunch_only',
    dietary_type: 'veg',
    dietLabel: 'Veg',
    price: 1050,
    basicItems: BASIC_MEAL_ITEMS.veg,
    description:
      "7-day Lunch Only Veg plan (12:00 PM – 1:00 PM). Daily menu may vary and is decided by Buji's Lunch Box.",
  },
  {
    id: 2,
    name: 'Weekly Non-Veg Subscription',
    duration_type: 'weekly',
    duration_days: 7,
    meal_type: 'lunch_only',
    dietary_type: 'non_veg',
    dietLabel: 'Non-Veg',
    price: 1400,
    basicItems: BASIC_MEAL_ITEMS.non_veg,
    description:
      "7-day Lunch Only Non-Veg plan (12:00 PM – 1:00 PM). Daily menu may vary and is decided by Buji's Lunch Box.",
  },
  {
    id: 3,
    name: 'Monthly Veg Subscription',
    duration_type: 'monthly',
    duration_days: 30,
    meal_type: 'lunch_only',
    dietary_type: 'veg',
    dietLabel: 'Veg',
    price: 4500,
    basicItems: BASIC_MEAL_ITEMS.veg,
    description:
      "30-day Lunch Only Veg plan (12:00 PM – 1:00 PM). Monthly subscribers do not select individual food items; Buji's Lunch Box provides the menu.",
  },
  {
    id: 4,
    name: 'Monthly Non-Veg Subscription',
    duration_type: 'monthly',
    duration_days: 30,
    meal_type: 'lunch_only',
    dietary_type: 'non_veg',
    dietLabel: 'Non-Veg',
    price: 6000,
    basicItems: BASIC_MEAL_ITEMS.non_veg,
    description:
      "30-day Lunch Only Non-Veg plan (12:00 PM – 1:00 PM). Monthly subscribers do not select individual food items; Buji's Lunch Box provides the menu.",
  },
]
