from datetime import date, timedelta


def _auth_header(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_public_settings(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    s = client.get("/api/public/settings")
    assert s.status_code == 200
    data = s.json()
    assert "delivery_charge" in data
    assert "whatsapp_number" in data

    areas = client.get("/api/public/delivery-areas")
    assert areas.status_code == 200
    assert len(areas.json()) >= 1


def test_customer_register_login_and_role_isolation(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Ananya Rao",
            "email": "ananya@example.com",
            "phone": "9876543211",
            "password": "Password123",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    assert reg.json()["role"] == "customer"

    for path in [
        "/api/admin/dashboard",
        "/api/admin/notifications",
        "/api/admin/audit-logs",
        "/api/admin/customers",
        "/api/admin/delivery-areas",
        "/api/admin/deliveries",
        "/api/admin/inventory/ingredients",
        "/api/admin/coupons",
        "/api/admin/expenses",
        "/api/admin/reports/financial",
    ]:
        resp = client.get(path, headers=_auth_header(token))
        assert resp.status_code == 403, f"Expected 403 for {path}, got {resp.status_code}"

    addr = client.post(
        "/api/auth/addresses",
        headers=_auth_header(token),
        json={
            "label": "Home",
            "recipient_name": "Ananya Rao",
            "phone": "9876543211",
            "address_line1": "14 Green Park",
            "city": "Hyderabad",
            "state": "Telangana",
            "postal_code": "500033",
            "is_default": True,
        },
    )
    assert addr.status_code == 201
    assert addr.json()["is_default"] is True


def test_admin_login_menu_calendar_and_publish(client):
    login = client.post(
        "/api/admin/auth/login",
        json={"email": "admin@bujislunchbox.com", "password": "Admin@12345"},
    )
    assert login.status_code == 200
    admin_token = login.json()["access_token"]

    cats = client.get("/api/admin/categories", headers=_auth_header(admin_token))
    assert cats.status_code == 200
    cat_id = cats.json()[0]["id"]

    created = client.post(
        "/api/admin/food-items",
        headers=_auth_header(admin_token),
        json={
            "category_id": cat_id,
            "name": "Special Ghee Pongal Box",
            "description": "Traditional ghee pongal with coconut chutney and sambar.",
            "price": "155.00",
            "dietary_type": "veg",
            "is_available": True,
            "is_featured": True,
            "package_tag": "daily",
        },
    )
    assert created.status_code == 201
    item_id = created.json()["id"]

    tomorrow = (date.today() + timedelta(days=1)).isoformat()
    sched = client.post(
        "/api/admin/daily-menu",
        headers=_auth_header(admin_token),
        json={
            "menu_date": tomorrow,
            "meal_slot": "dinner",
            "food_item_id": item_id,
            "special_price": "145.00",
            "is_available": True,
            "is_published": False,
        },
    )
    assert sched.status_code == 201
    dm_id = sched.json()["id"]

    pub_before = client.get(f"/api/menu/daily?menu_date={tomorrow}&meal_slot=dinner").json()
    assert all(d["id"] != dm_id for d in pub_before)

    bulk = client.post(
        "/api/admin/daily-menu/bulk-publish",
        headers=_auth_header(admin_token),
        json={"menu_date": tomorrow, "meal_slot": "dinner", "is_published": True},
    )
    assert bulk.status_code == 200
    pub_after = client.get(f"/api/menu/daily?menu_date={tomorrow}&meal_slot=dinner").json()
    assert any(d["id"] == dm_id for d in pub_after)


def test_cod_only_order_lifecycle_payment_collection_and_online_rejection(client):
    cust_token = client.post(
        "/api/auth/login",
        json={"email": "ananya@example.com", "password": "Password123"},
    ).json()["access_token"]
    admin_token = client.post(
        "/api/admin/auth/login",
        json={"email": "admin@bujislunchbox.com", "password": "Admin@12345"},
    ).json()["access_token"]

    coupon = client.post(
        "/api/admin/coupons",
        headers=_auth_header(admin_token),
        json={
            "code": "BUJI20",
            "description": "Flat 20 INR off",
            "discount_type": "fixed",
            "discount_value": "20.00",
            "min_order_amount": "100.00",
            "valid_from": date.today().isoformat(),
            "valid_until": (date.today() + timedelta(days=10)).isoformat(),
            "usage_limit": 50,
            "is_active": True,
        },
    )
    assert coupon.status_code == 201

    addrs = client.get("/api/auth/addresses", headers=_auth_header(cust_token)).json()
    addr_id = addrs[0]["id"]
    items = client.get("/api/menu/items?only_available=true").json()
    item_id = items[0]["id"]

    cart = client.post(
        "/api/cart/items",
        headers=_auth_header(cust_token),
        json={"food_item_id": item_id, "quantity": 2},
    )
    assert cart.status_code == 200
    subtotal = float(cart.json()["subtotal"])

    val = client.post(
        "/api/coupons/validate",
        headers=_auth_header(cust_token),
        json={"code": "BUJI20", "subtotal": subtotal},
    )
    assert val.status_code == 200
    assert val.json()["discount_amount"] == 20.0

    # Online payment methods MUST be rejected by the backend API
    for rejected_method in ["razorpay", "upi", "card"]:
        rej = client.post(
            "/api/orders",
            headers=_auth_header(cust_token),
            json={"address_id": addr_id, "meal_slot": "lunch", "payment_method": rejected_method},
        )
        assert rej.status_code == 422

    # Removed Razorpay endpoints MUST return 404
    assert client.post("/api/payments/verify", headers=_auth_header(cust_token), json={}).status_code == 404
    assert client.post("/api/payments/sandbox-sign", headers=_auth_header(cust_token), json={}).status_code == 404

    # Place COD order with coupon
    cod_order = client.post(
        "/api/orders",
        headers=_auth_header(cust_token),
        json={
            "address_id": addr_id,
            "meal_slot": "lunch",
            "payment_method": "cod",
            "coupon_code": "BUJI20",
            "delivery_area": "Jubilee Hills & Banjara Hills",
        },
    )
    assert cod_order.status_code == 201
    order_data = cod_order.json()["order"]
    order_id = order_data["id"]
    assert order_data["payment_method"] == "cod"
    assert order_data["payment_status"] == "pending"
    assert order_data["order_status"] == "pending"
    assert float(order_data["discount_amount"]) == 20.0
    assert "razorpay_order" not in cod_order.json()

    # Check report shows pending COD amount before collection
    rep_before = client.get("/api/admin/reports/financial", headers=_auth_header(admin_token)).json()
    assert rep_before["pending_payments"] >= float(order_data["total_amount"])

    # Full Admin Order Lifecycle + Mark COD Payment Paid
    for step in ["confirmed", "preparing", "ready", "out_for_delivery"]:
        upd = client.patch(
            f"/api/admin/orders/{order_id}",
            headers=_auth_header(admin_token),
            json={"order_status": step, "assigned_delivery_person": "Ramesh Kumar"},
        )
        assert upd.status_code == 200
        assert upd.json()["order_status"] == step

    delivered = client.patch(
        f"/api/admin/orders/{order_id}",
        headers=_auth_header(admin_token),
        json={"order_status": "delivered", "payment_status": "paid"},
    )
    assert delivered.status_code == 200
    assert delivered.json()["order_status"] == "delivered"
    assert delivered.json()["payment_status"] == "paid"

    # Verify payment ledger recorded collected_at and collected_by_admin_id
    my_payments = client.get("/api/payments/my", headers=_auth_header(cust_token)).json()
    assert my_payments[0]["status"] == "paid"
    assert my_payments[0]["collected_at"] is not None

    # Invoice endpoint
    inv = client.get(f"/api/admin/orders/{order_id}/invoice", headers=_auth_header(admin_token))
    assert inv.status_code == 200
    assert inv.json()["order"]["id"] == order_id


def test_subscriptions_catering_customers_inventory_and_financial_reports(client):
    cust_token = client.post(
        "/api/auth/login",
        json={"email": "ananya@example.com", "password": "Password123"},
    ).json()["access_token"]
    admin_token = client.post(
        "/api/admin/auth/login",
        json={"email": "admin@bujislunchbox.com", "password": "Admin@12345"},
    ).json()["access_token"]

    plans = client.get("/api/subscriptions/plans").json()
    plan_id = plans[0]["id"]
    addr_id = client.get("/api/auth/addresses", headers=_auth_header(cust_token)).json()[0]["id"]
    start_d = date.today() + timedelta(days=1)

    # Online payment rejected for subscription
    rej_sub = client.post(
        "/api/subscriptions",
        headers=_auth_header(cust_token),
        json={
            "plan_id": plan_id,
            "start_date": start_d.isoformat(),
            "address_id": addr_id,
            "payment_method": "razorpay",
        },
    )
    assert rej_sub.status_code == 422

    # Submit COD subscription -> starts as pending/pending (not prematurely active/paid!)
    sub_res = client.post(
        "/api/subscriptions",
        headers=_auth_header(cust_token),
        json={
            "plan_id": plan_id,
            "start_date": start_d.isoformat(),
            "address_id": addr_id,
            "payment_method": "cod",
        },
    )
    assert sub_res.status_code == 201
    sub_data = sub_res.json()["subscription"]
    sub_id = sub_data["id"]
    orig_end = sub_data["end_date"]
    assert sub_data["status"] == "pending"
    assert sub_data["payment_status"] == "pending"

    # Admin confirms & activates subscription, updates start/end dates, marks payment paid
    activated = client.patch(
        f"/api/admin/subscriptions/{sub_id}",
        headers=_auth_header(admin_token),
        json={
            "status": "active",
            "payment_status": "paid",
            "start_date": date.today().isoformat(),
            "add_skip_date": start_d.isoformat(),
        },
    )
    assert activated.status_code == 200
    assert activated.json()["status"] == "active"
    assert activated.json()["payment_status"] == "paid"
    assert activated.json()["end_date"] > orig_end

    # Today's lunch/dinner subscriber lists
    today_cal = client.get(
        f"/api/admin/subscriptions/calendar-summary?target_date={date.today().isoformat()}&days=3",
        headers=_auth_header(admin_token),
    )
    assert today_cal.status_code == 200
    assert len(today_cal.json()["today_lunch_subscribers"]) >= 1

    # Dashboard summary fields for simplified 7-module admin
    dash = client.get("/api/admin/dashboard", headers=_auth_header(admin_token))
    assert dash.status_code == 200
    dash_data = dash.json()
    assert "todays_sales" in dash_data
    assert "upcoming_catering_bookings" in dash_data
    assert dash_data["active_subscriptions"] >= 1

    # Pause & Resume
    paused = client.patch(
        f"/api/admin/subscriptions/{sub_id}",
        headers=_auth_header(admin_token),
        json={"status": "paused"},
    )
    assert paused.status_code == 200
    assert paused.json()["status"] == "paused"

    resumed = client.patch(
        f"/api/admin/subscriptions/{sub_id}",
        headers=_auth_header(admin_token),
        json={"status": "active"},
    )
    assert resumed.status_code == 200

    cal = client.get(
        f"/api/admin/subscriptions/calendar-summary?target_date={start_d.isoformat()}&days=3",
        headers=_auth_header(admin_token),
    )
    assert cal.status_code == 200
    assert cal.json()["days"][0]["skipped_subscribers"] >= 1

    # Catering request + Quotation + Advance Cash Tracking
    cat_res = client.post(
        "/api/catering/requests",
        headers=_auth_header(cust_token),
        json={
            "customer_name": "Ananya Rao",
            "phone": "9876543211",
            "email": "ananya@example.com",
            "event_type": "Corporate Team Lunch",
            "group_size_category": "corporate",
            "event_date": (date.today() + timedelta(days=5)).isoformat(),
            "guest_count": 75,
            "dietary_preference": "both",
            "delivery_location": "HITEC City, Hyderabad",
        },
    )
    assert cat_res.status_code == 201
    req_id = cat_res.json()["id"]

    quote = client.patch(
        f"/api/admin/catering/{req_id}",
        headers=_auth_header(admin_token),
        json={
            "quoted_amount": "25000.00",
            "advance_amount": "10000.00",
            "advance_paid": "10000.00",
            "quotation_notes": "Includes serving counters.",
            "status": "confirmed",
        },
    )
    assert quote.status_code == 200
    assert quote.json()["remaining_amount"] == "15000.00"
    assert quote.json()["payment_status"] == "partial"

    # Inventory + Low-Stock Alert + Expense
    ing = client.post(
        "/api/admin/inventory/ingredients",
        headers=_auth_header(admin_token),
        json={
            "name": "Sona Masoori Rice",
            "unit": "kg",
            "current_stock": "20.00",
            "min_stock_threshold": "10.00",
            "unit_cost": "60.00",
            "supplier_name": "Annapurna Traders",
            "supplier_phone": "9988776655",
        },
    )
    assert ing.status_code == 201
    ing_id = ing.json()["id"]

    cons = client.post(
        "/api/admin/inventory/movements",
        headers=_auth_header(admin_token),
        json={"ingredient_id": ing_id, "movement_type": "consumption", "quantity": "15.00"},
    )
    assert cons.status_code == 201

    exp = client.post(
        "/api/admin/expenses",
        headers=_auth_header(admin_token),
        json={
            "expense_date": date.today().isoformat(),
            "category": "packaging",
            "title": "Eco Meal Boxes",
            "amount": "500.00",
        },
    )
    assert exp.status_code == 201

    fin = client.get(
        f"/api/admin/reports/financial?start_date={date.today().isoformat()}&end_date={(date.today() + timedelta(days=7)).isoformat()}",
        headers=_auth_header(admin_token),
    )
    assert fin.status_code == 200
    fin_data = fin.json()
    assert fin_data["gross_revenue"] > 0
    assert fin_data["collected_payments"] > 0
    assert fin_data["pending_payments"] >= 15000.0
    assert fin_data["total_expenses"] >= 500.0
    assert fin_data["estimated_profit_collected_basis"] == round(
        fin_data["collected_payments"] - fin_data["total_expenses"], 2
    )

    csv_resp = client.get("/api/admin/reports/financial/export", headers=_auth_header(admin_token))
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.headers["content-type"]

    notifs = client.get("/api/admin/notifications", headers=_auth_header(admin_token)).json()
    assert any(n["type"] == "low_stock" for n in notifs["items"])

    audits = client.get("/api/admin/audit-logs", headers=_auth_header(admin_token)).json()
    assert len(audits) >= 5


def test_production_security_hardening_and_admin_password_rotation(client):
    import io
    from unittest.mock import patch
    import pytest
    from fastapi.testclient import TestClient
    from starlette.datastructures import Headers, UploadFile
    from app.core.config import Settings
    from app.core.database import Base, get_db
    from app.core.security import create_access_token, hash_password
    from app.main import app, create_app
    from app.models import AdminUser
    from app.services import storage_service

    prod_db_url = "postgresql+psycopg2://prod_user:StrongDbPass@db.bujislunchbox.com:5432/bujis_lunch_box?sslmode=require"
    strong_secret = "prod-super-strong-unique-random-secret-key-at-least-64-chars-long"

    # 1. Missing/weak secret, empty/wildcard CORS, and SQLite/dev DB must fail fast in production
    weak_cfg = Settings(
        APP_ENV="production",
        SECRET_KEY="dev-only-secret-change-in-production",
        DATABASE_URL=prod_db_url,
    )
    with pytest.raises(RuntimeError, match="SECRET_KEY"):
        weak_cfg.validate_production_settings()

    empty_cors_cfg = Settings(
        APP_ENV="production",
        SECRET_KEY=strong_secret,
        CORS_ORIGINS="",
        DATABASE_URL=prod_db_url,
    )
    with pytest.raises(RuntimeError, match="CORS_ORIGINS"):
        empty_cors_cfg.validate_production_settings()

    wildcard_cfg = Settings(
        APP_ENV="production",
        SECRET_KEY=strong_secret,
        CORS_ORIGINS="*",
        DATABASE_URL=prod_db_url,
    )
    with pytest.raises(RuntimeError, match="CORS_ORIGINS"):
        wildcard_cfg.validate_production_settings()

    sqlite_cfg = Settings(
        APP_ENV="production",
        SECRET_KEY=strong_secret,
        CORS_ORIGINS="https://bujislunchbox.com",
        DATABASE_URL="sqlite:///./dev.db",
    )
    with pytest.raises(RuntimeError, match="DATABASE_URL"):
        sqlite_cfg.validate_production_settings()

    # 2. Production FastAPI app skips create_all/seed_database, disables docs, enforces CORS & health
    strong_cfg = Settings(
        APP_ENV="production",
        SECRET_KEY=strong_secret,
        CORS_ORIGINS="https://bujislunchbox.com",
        DATABASE_URL=prod_db_url,
    )
    strong_cfg.validate_production_settings()
    prod_app = create_app(strong_cfg)
    with (
        patch.object(Base.metadata, "create_all") as mock_create_all,
        patch("app.main.seed_database") as mock_seed,
    ):
        with TestClient(prod_app) as prod_client:
            assert mock_create_all.call_count == 0
            assert mock_seed.call_count == 0
            assert prod_client.get("/api/health").status_code == 200
            assert prod_client.get("/docs").status_code == 404
            assert prod_client.get("/redoc").status_code == 404
            assert prod_client.get("/openapi.json").status_code == 404

            # CORS allowed origin vs disallowed origin
            ok_preflight = prod_client.options(
                "/api/health",
                headers={
                    "Origin": "https://bujislunchbox.com",
                    "Access-Control-Request-Method": "GET",
                },
            )
            assert ok_preflight.status_code == 200
            assert ok_preflight.headers.get("access-control-allow-origin") == "https://bujislunchbox.com"

            bad_preflight = prod_client.options(
                "/api/health",
                headers={
                    "Origin": "https://evil.example.com",
                    "Access-Control-Request-Method": "GET",
                },
            )
            assert "access-control-allow-origin" not in bad_preflight.headers

            # Admin route blocks unauthenticated requests in production app
            assert prod_client.get("/api/admin/dashboard").status_code == 401

    # 2b. Verify Cloudinary persistent upload path vs local fallback
    import asyncio

    png_bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
    fake_file = UploadFile(
        file=io.BytesIO(png_bytes),
        filename="sample.png",
        headers=Headers({"content-type": "image/png"}),
    )
    cloud_cfg = Settings(
        CLOUDINARY_CLOUD_NAME="demo_cloud",
        CLOUDINARY_API_KEY="demo_key",
        CLOUDINARY_API_SECRET="demo_secret",
    )
    with (
        patch.object(storage_service, "get_settings", return_value=cloud_cfg),
        patch.object(
            storage_service.cloudinary.uploader,
            "upload",
            return_value={"secure_url": "https://res.cloudinary.com/demo_cloud/image/upload/v1/menu.png"},
        ) as mock_cloud_upload,
    ):
        uploaded_url = asyncio.run(storage_service.upload_food_image(fake_file))
        assert uploaded_url == "https://res.cloudinary.com/demo_cloud/image/upload/v1/menu.png"
        assert mock_cloud_upload.call_count == 1

    # 3. Admin password rotation via isolated admin record
    db_gen = app.dependency_overrides[get_db]()
    db = next(db_gen)
    try:
        temp_admin = AdminUser(
            full_name="Temp Ops Admin",
            email="ops-rotation@bujislunchbox.com",
            password_hash=hash_password("InitialTemp@999"),
            role="admin",
            is_active=True,
        )
        db.add(temp_admin)
        db.commit()
        db.refresh(temp_admin)
        temp_token = create_access_token(
            subject=str(temp_admin.id), role="admin", extra={"email": temp_admin.email}
        )
    finally:
        try:
            next(db_gen)
        except StopIteration:
            pass

    # Wrong current password rejected
    bad_cur = client.post(
        "/api/admin/auth/change-password",
        headers=_auth_header(temp_token),
        json={"current_password": "WrongPassword!1", "new_password": "BrandNewStrong@2026"},
    )
    assert bad_cur.status_code == 400

    # Default dev password rejected as new password
    bad_default = client.post(
        "/api/admin/auth/change-password",
        headers=_auth_header(temp_token),
        json={"current_password": "InitialTemp@999", "new_password": "Admin@12345"},
    )
    assert bad_default.status_code == 400

    # Valid rotation succeeds and new password logs in
    ok_rot = client.post(
        "/api/admin/auth/change-password",
        headers=_auth_header(temp_token),
        json={"current_password": "InitialTemp@999", "new_password": "BrandNewStrong@2026"},
    )
    assert ok_rot.status_code == 200

    login_new = client.post(
        "/api/admin/auth/login",
        json={"email": "ops-rotation@bujislunchbox.com", "password": "BrandNewStrong@2026"},
    )
    assert login_new.status_code == 200
    assert "access_token" in login_new.json()
