# Buji's Lunch Box — Full-Stack Food Ordering, Subscription & Catering Platform

A complete full-stack web application for **Buji's Lunch Box** featuring:
- **Customer Portal**: Daily Veg/Non-Veg meal ordering, Festival & Travel boxes, Weekly/Monthly meal subscriptions (Lunch Only, Dinner Only, Lunch + Dinner), Catering quotation requests, Customer Account with saved addresses & live delivery tracking, Cash on Delivery (COD) checkout, and Contact/WhatsApp integration.
- **Secure Admin Dashboard (7 Modules)**: Dashboard Overview, Daily Menu & Scheduled Calendar (with image upload), Order & Delivery Management + Printable Invoices, Subscription Plans & Daily Lists, Catering Quotations & Cash Balance Tracking, Customers Directory, and Business Settings.
- **Backend**: Python FastAPI + SQLAlchemy 2.0 + Alembic migrations + PostgreSQL 17 + JWT authentication + Cloudinary upload (with local `/uploads` dev fallback).
- **Frontend**: React 18 + Vite + Tailwind CSS + Axios.

## Quick Start (Development)

### 1. Database (PostgreSQL 17)
Using Docker Compose:
```bash
docker compose up -d
```
Or point `backend/.env` `DATABASE_URL` to your local PostgreSQL 17 instance and create database `bujis_lunch_box`.

### 2. Backend Setup & Migrations
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```
- FastAPI Swagger docs (enabled only when `APP_ENV != production`): `http://127.0.0.1:8000/docs`
- Default dev Admin login (from `backend/.env`): `admin@bujislunchbox.com` / `Admin@12345`

### 3. Frontend Setup
```powershell
cd frontend
npm run dev
```
- Frontend URL: `http://localhost:5173`

### 4. Automated Tests & Build
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v

cd ..\frontend
npm run build
```

## Production Hardening & Operations

### 1. Generate a Secure 64-Character `SECRET_KEY`
Run one of these on your deployment host (never reuse dev secrets):
```bash
python -c "import secrets; print(secrets.token_hex(32))"
# or
openssl rand -hex 32
```

### 2. Required Production Environment Variables
Copy [backend/.env.production.example](backend/.env.production.example) to `backend/.env` and [frontend/.env.production.example](frontend/.env.production.example) to `frontend/.env.production`:
- Set `APP_ENV=production` (disables `/docs`, `/redoc`, `/openapi.json`, disables `Base.metadata.create_all` & dev seeding, and fails fast if `SECRET_KEY`, `CORS_ORIGINS`, or `DATABASE_URL` uses unsafe/dev values).
- Set `CORS_ORIGINS` to your exact HTTPS frontend origin(s), never `*`.
- Set `DATABASE_URL` to your dedicated production PostgreSQL database (never your local dev DB).
- Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` for persistent HTTPS media URLs across redeploys.
- Set `VITE_API_BASE_URL` in `frontend/.env.production` to your backend HTTPS origin (`https://api.yourdomain.com`) when frontend and backend run on separate domains (or leave empty for same-origin reverse proxy via `frontend/nginx.conf`).

### 3. Safe Admin Password Rotation Procedure
1. Sign in via `POST /api/admin/auth/login` to obtain a short-lived admin JWT (`access_token`).
2. Call `POST /api/admin/auth/change-password` with `Authorization: Bearer <token>` and JSON `{"current_password": "...", "new_password": "<10+ char strong password>"}` (the endpoint rejects `Admin@12345`).
3. Verify login fails with the old password (`401`) and succeeds with the new password (`200`).
4. Remove any temporary password from `INITIAL_ADMIN_PASSWORD` in `backend/.env`.

### 4. Production Deployment (Docker Compose / VPS + HTTPS Reverse Proxy)
```bash
# 1. Configure backend/.env from backend/.env.production.example
# 2. Export DB credentials for PostgreSQL container
export POSTGRES_DB=bujis_lunch_box
export POSTGRES_USER=bujis_prod_user
export POSTGRES_PASSWORD='<STRONG_DB_PASSWORD>'

# 3. Build & start PostgreSQL 17, FastAPI/Uvicorn (runs alembic upgrade head), and Nginx
docker compose -f docker-compose.prod.yml up -d --build

# 4. Verify health & docs disabled
curl -f http://127.0.0.1/api/health
```
Place TLS/HTTPS termination (Caddy, Nginx + Certbot, or Cloudflare/ALB) in front of port `80/443`. For split hosting (e.g., Render/Railway backend + Vercel/Cloudflare Pages frontend), build frontend with `VITE_API_BASE_URL=https://api.yourdomain.com npm run build` and start backend with `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers`.

### 5. PostgreSQL Backup & Recovery (`pg_dump` / `pg_restore`)
Create a compressed backup before deployments or schema migrations:
```powershell
$env:PGPASSWORD="YOUR_DB_PASSWORD"
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -h <PROD_DB_HOST> -p 5432 -U <DB_USER> -d bujis_lunch_box -F c -f "bujis_lunch_box_backup_$(Get-Date -Format 'yyyyMMdd_HHmm').dump"
```
Inspect or restore into a target database:
```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" --list "bujis_lunch_box_backup_YYYYMMDD_HHMM.dump"
$env:PGPASSWORD="YOUR_DB_PASSWORD"
& "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -h <PROD_DB_HOST> -p 5432 -U <DB_USER> -d bujis_lunch_box --clean --if-exists "bujis_lunch_box_backup_YYYYMMDD_HHMM.dump"
```
