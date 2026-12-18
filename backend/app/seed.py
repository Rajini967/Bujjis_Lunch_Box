from datetime import date
from decimal import Decimal
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.models import (
    AdminUser,
    BusinessSetting,
    DailyMenu,
    DeliveryArea,
    FoodCategory,
    FoodItem,
    SubscriptionMenu,
    SubscriptionPlan,
)


DEFAULT_BUSINESS_SETTINGS = [
    ("business_name", "Buji's Lunch Box", "string", "Display name of the food business"),
    ("logo_url", "/logo.png", "string", "Brand logo URL"),
    ("tagline", "Home of Fresh Meals • Taste Like Home", "string", "Primary brand tagline"),
    ("phone", "+91 98765 43210", "string", "Primary customer care phone number"),
    ("whatsapp_number", "919876543210", "string", "WhatsApp number without + for click-to-chat"),
    ("email", "hello@bujislunchbox.com", "string", "Business contact email"),
    ("address", "Plot 42, Annapurna Enclave, Jubilee Hills, Hyderabad, Telangana 500033", "string", "Kitchen & dispatch address"),
    ("delivery_charge", "30.00", "number", "Standard delivery fee in INR for daily orders"),
    ("free_delivery_threshold", "499.00", "number", "Order subtotal above which delivery is free"),
    ("tax_percentage", "5.00", "number", "GST / tax percentage applied to daily orders"),
    ("lunch_timings", "11:30 AM – 2:30 PM", "string", "Daily lunch delivery window"),
    ("dinner_timings", "7:00 PM – 9:30 PM", "string", "Daily dinner delivery window"),
    ("service_hours", "Mon – Sun: Lunch 11:30 AM – 2:30 PM | Dinner 7:00 PM – 9:30 PM", "string", "Kitchen operating hours"),
    ("map_embed_url", "https://www.google.com/maps?q=Hyderabad&output=embed", "string", "Google Maps embed URL"),
    ("cod_enabled", "true", "boolean", "Enable Cash on Delivery checkout"),
]


def seed_database(db: Session) -> None:
    """Seed initial admin, dynamic business settings, categories, sample menu & subscription plans."""
    settings = get_settings()

    # 1. Seed initial admin user if missing (never allow default dev password in production)
    admin_exists = db.query(AdminUser).filter(AdminUser.email == settings.INITIAL_ADMIN_EMAIL).first()
    if not admin_exists:
        if settings.is_production and settings.INITIAL_ADMIN_PASSWORD == "Admin@12345":
            raise RuntimeError(
                "Refusing to seed default Admin@12345 password in production. Set a strong INITIAL_ADMIN_PASSWORD."
            )
        db.add(
            AdminUser(
                full_name=settings.INITIAL_ADMIN_NAME,
                email=settings.INITIAL_ADMIN_EMAIL,
                password_hash=hash_password(settings.INITIAL_ADMIN_PASSWORD),
                role="superadmin",
                is_active=True,
            )
        )

    # 2. Seed business settings (all configurable from Admin Dashboard)
    for key, val, vtype, desc in DEFAULT_BUSINESS_SETTINGS:
        existing = db.query(BusinessSetting).filter(BusinessSetting.key == key).first()
        if not existing:
            db.add(BusinessSetting(key=key, value=val, value_type=vtype, description=desc))

    db.flush()

    # 3. Seed Food Categories if empty
    if db.query(FoodCategory).count() == 0:
        categories = [
            FoodCategory(name="Veg Lunch Boxes", slug="veg-lunch-boxes", dietary_type="veg", description="Wholesome homemade vegetarian lunch boxes prepared fresh daily.", sort_order=1),
            FoodCategory(name="Non-Veg Lunch Boxes", slug="non-veg-lunch-boxes", dietary_type="non_veg", description="Aromatic homemade chicken, mutton, and egg lunch boxes.", sort_order=2),
            FoodCategory(name="Festival Special Packages", slug="festival-special-packages", dietary_type="both", description="Traditional festive feasts packed hygienically for celebrations.", sort_order=3),
            FoodCategory(name="Travel Food Packages", slug="travel-food-packages", dietary_type="both", description="Spill-proof, fresh travel-friendly meal boxes for long journeys.", sort_order=4),
        ]
        db.add_all(categories)
        db.flush()

        cat_map = {c.slug: c.id for c in categories}

        items = [
            FoodItem(
                category_id=cat_map["veg-lunch-boxes"],
                name="Classic Home Veg Lunch Box",
                slug="classic-home-veg-lunch-box",
                description="Steamed rice, 2 soft phulkas, dal tadka, seasonal veg fry, sambar, curd, pickle & sweet.",
                price=Decimal("140.00"),
                dietary_type="veg",
                image_url="/images/veg-lunch-box.png",
                is_available=True,
                is_featured=True,
                is_daily_special=True,
                package_tag="daily",
            ),
            FoodItem(
                category_id=cat_map["veg-lunch-boxes"],
                name="Executive Paneer Thali Box",
                slug="executive-paneer-thali-box",
                description="Paneer butter masala, jeera rice, 3 butter chapatis, dal makhani, salad, curd & gulab jamun.",
                price=Decimal("185.00"),
                dietary_type="veg",
                image_url="/images/veg-lunch-box.png",
                is_available=True,
                is_featured=True,
                is_daily_special=True,
                package_tag="daily",
            ),
            FoodItem(
                category_id=cat_map["non-veg-lunch-boxes"],
                name="Buji's Signature Chicken Dum Biryani Box",
                slug="bujis-signature-chicken-dum-biryani-box",
                description="Slow-cooked Hyderabadi chicken dum biryani served with mirchi ka salan, onion raita & boiled egg.",
                price=Decimal("220.00"),
                dietary_type="non_veg",
                image_url="/images/nonveg-lunch-box.png",
                is_available=True,
                is_featured=True,
                is_daily_special=True,
                package_tag="daily",
            ),
            FoodItem(
                category_id=cat_map["non-veg-lunch-boxes"],
                name="Homestyle Andhra Chicken Curry Meal Box",
                slug="homestyle-andhra-chicken-curry-meal-box",
                description="Homestyle spicy chicken curry, steamed sona masoori rice, 2 flaky parottas, rasam & curd.",
                price=Decimal("210.00"),
                dietary_type="non_veg",
                image_url="/images/nonveg-lunch-box.png",
                is_available=True,
                is_featured=True,
                is_daily_special=True,
                package_tag="daily",
            ),
            FoodItem(
                category_id=cat_map["festival-special-packages"],
                name="Festival Traditional Feast Box (Family of 4)",
                slug="festival-traditional-feast-box",
                description="Pulihora, sweet payasam, masala vada, paneer curry, dal, poori, pachadi & festive sweets.",
                price=Decimal("799.00"),
                dietary_type="veg",
                image_url="/images/festival-travel-box.png",
                is_available=True,
                is_featured=True,
                is_daily_special=False,
                package_tag="festival",
            ),
            FoodItem(
                category_id=cat_map["travel-food-packages"],
                name="Spill-Proof Journey Combo Box",
                slug="spill-proof-journey-combo-box",
                description="Tamarind rice, curd rice, 4 chapatis with dry aloo bhaji, pickle & sweet packed for 12-hour freshness.",
                price=Decimal("175.00"),
                dietary_type="veg",
                image_url="/images/festival-travel-box.png",
                is_available=True,
                is_featured=False,
                is_daily_special=False,
                package_tag="travel",
            ),
        ]
        db.add_all(items)
        db.flush()

        today = date.today()
        for item in items[:4]:
            db.add(
                DailyMenu(
                    menu_date=today,
                    meal_slot="lunch",
                    food_item_id=item.id,
                    is_available=True,
                    notes="Freshly prepared today",
                )
            )

    # 4. Seed Subscription Plans if empty (Admin editable)
    if db.query(SubscriptionPlan).count() == 0:
        plans = [
            SubscriptionPlan(name="Weekly Veg — Lunch Only", duration_type="weekly", duration_days=7, meal_type="lunch_only", dietary_type="veg", price=Decimal("900.00"), description="7 days of freshly cooked homemade vegetarian lunch delivered on time."),
            SubscriptionPlan(name="Weekly Veg — Dinner Only", duration_type="weekly", duration_days=7, meal_type="dinner_only", dietary_type="veg", price=Decimal("900.00"), description="7 days of light, comforting homemade vegetarian dinner."),
            SubscriptionPlan(name="Weekly Veg — Lunch + Dinner", duration_type="weekly", duration_days=7, meal_type="lunch_and_dinner", dietary_type="veg", price=Decimal("1700.00"), description="Complete 7-day veg meal coverage for both lunch and dinner."),
            SubscriptionPlan(name="Weekly Non-Veg — Lunch Only", duration_type="weekly", duration_days=7, meal_type="lunch_only", dietary_type="non_veg", price=Decimal("1250.00"), description="7 days of homestyle non-veg lunch boxes (with balanced veg sides)."),
            SubscriptionPlan(name="Monthly Veg — Lunch Only", duration_type="monthly", duration_days=30, meal_type="lunch_only", dietary_type="veg", price=Decimal("3400.00"), description="30 days of hygienic home-cooked vegetarian lunch."),
            SubscriptionPlan(name="Monthly Veg — Dinner Only", duration_type="monthly", duration_days=30, meal_type="dinner_only", dietary_type="veg", price=Decimal("3400.00"), description="30 days of freshly prepared vegetarian dinner."),
            SubscriptionPlan(name="Monthly Veg — Lunch + Dinner", duration_type="monthly", duration_days=30, meal_type="lunch_and_dinner", dietary_type="veg", price=Decimal("6400.00"), description="Best value 30-day Lunch + Dinner homemade subscription."),
            SubscriptionPlan(name="Monthly Non-Veg — Lunch + Dinner", duration_type="monthly", duration_days=30, meal_type="lunch_and_dinner", dietary_type="non_veg", price=Decimal("8500.00"), description="30 days of hearty Lunch + Dinner with chicken/egg specials."),
        ]
        db.add_all(plans)

    # 5. Seed Weekly Subscription Menu Schedule if empty (Admin managed)
    if db.query(SubscriptionMenu).count() == 0:
        weekly_menu = [
            ("monday", "lunch", "veg", "Homestyle Dal Fry & Jeera Rice Box", "Jeera Rice, 2 Phulkas, Yellow Dal Fry, Aloo Gobi, Curd, Pickle"),
            ("monday", "dinner", "veg", "Soft Phulka & Mixed Veg Curry", "3 Phulkas, Mixed Veg Korma, Steamed Rice, Tomato Rasam"),
            ("tuesday", "lunch", "non_veg", "Andhra Chicken Curry Meal", "Steamed Rice, Andhra Chicken Curry, 2 Parottas, Raita"),
            ("tuesday", "dinner", "veg", "Paneer Tikka Masala & Chapati", "3 Chapatis, Paneer Butter Masala, Jeera Rice, Salad"),
            ("wednesday", "lunch", "veg", "South Indian Sambar & Poriyal Thali", "Rice, Drumstick Sambar, Beans Poriyal, Appalam, Curd, Sweet"),
            ("wednesday", "dinner", "non_veg", "Egg Masala & Chapati Combo", "3 Chapatis, Homestyle Egg Masala, Pulao, Cucumber Raita"),
            ("thursday", "lunch", "veg", "Rajma Chawal & Bhindi Fry", "Basmati Rice, Punjabi Rajma, Crispy Bhindi, 2 Phulkas, Boondi Raita"),
            ("thursday", "dinner", "veg", "Palak Paneer & Butter Roti", "3 Rotis, Palak Paneer, Dal Tadka, Steamed Rice"),
            ("friday", "lunch", "non_veg", "Hyderabadi Chicken Dum Biryani", "Chicken Dum Biryani, Mirchi Ka Salan, Onion Raita, Boiled Egg"),
            ("friday", "dinner", "veg", "Veg Pulao & Chana Masala", "Veg Pulao, Chana Masala, 2 Phulkas, Mint Raita"),
            ("saturday", "lunch", "veg", "Weekend Special Veg Feast", "Ghee Rice, Paneer Kadai, Dal Makhani, 2 Butter Naans, Gulab Jamun"),
            ("saturday", "dinner", "non_veg", "Pepper Chicken & Flaky Parotta", "2 Parottas, Pepper Chicken Roast, Steamed Rice, Rasam"),
            ("sunday", "lunch", "non_veg", "Sunday Family Biryani & Kebab Box", "Special Chicken Biryani, Chicken 65 (2 pcs), Salan, Raita, Sweet"),
            ("sunday", "dinner", "veg", "Comfort Khichdi & Kadhi Box", "Moong Dal Khichdi, Gujarati Kadhi, Roasted Papad, Pickle"),
        ]
        for day, slot, diet, title, desc in weekly_menu:
            db.add(
                SubscriptionMenu(
                    day_of_week=day,
                    meal_slot=slot,
                    dietary_type=diet,
                    title=title,
                    items_description=desc,
                    is_active=True,
                )
            )

    db.commit()

    # 6. Seed default Delivery Areas if empty (Admin editable)
    if db.query(DeliveryArea).count() == 0:
        db.add_all(
            [
                DeliveryArea(name="Jubilee Hills & Banjara Hills", postal_codes="500033,500034", delivery_fee=Decimal("25.00"), min_order_amount=Decimal("100.00"), estimated_time="30-40 mins"),
                DeliveryArea(name="HITEC City & Madhapur", postal_codes="500081", delivery_fee=Decimal("30.00"), min_order_amount=Decimal("120.00"), estimated_time="35-45 mins"),
                DeliveryArea(name="Gachibowli & Kondapur", postal_codes="500032,500084", delivery_fee=Decimal("35.00"), min_order_amount=Decimal("150.00"), estimated_time="40-50 mins"),
            ]
        )
        db.commit()
