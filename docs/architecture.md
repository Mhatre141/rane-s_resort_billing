# System Architecture Documentation

**Project Name:** Rane's Resort Billing System  
**Application Scope:** Single-Admin Room-Based Billing & Invoice Management  
**Architecture Classification:** Decoupled SPA + REST API + Managed Relational DB  

---

## 1. Executive Architecture Overview

Rane's Resort is a beachside cottage retreat requiring a focused, room-centric billing and invoice management system. The architecture is intentionally decoupled into an optimized Single Page Application (SPA) on the frontend and an asynchronous Python REST API on the backend, backed by PostgreSQL.

```
┌────────────────────────────────┐         HTTPS / REST API         ┌────────────────────────────────┐
│        Vercel Edge CDN         │ ◄──────────────────────────────► │       Render Web Service       │
│  React 18 + Vite + Tailwind    │       (JSON + Bearer JWT)        │      FastAPI + Python 3.9+     │
│   (Coastal Luxury Aesthetic)   │                                  │   (ReportLab Native PDF Engine) │
└────────────────────────────────┘                                  └───────────────┬────────────────┘
                                                                                    │
                                                                   SQLAlchemy 2.0   │ Connection Pool
                                                                   Alembic Migr.    │ SSL Encrypted
                                                                                    ▼
                                                                    ┌────────────────────────────────┐
                                                                    │       Managed PostgreSQL       │
                                                                    │   (Render PG / Supabase / AWS) │
                                                                    └────────────────────────────────┘
                                                                                    │
                                                                    Permanent PDF   │ Presigned Upload /
                                                                    Storage Sync    │ Direct Stream
                                                                                    ▼
                                                                    ┌────────────────────────────────┐
                                                                    │   S3-Compatible Object Store   │
                                                                    │ (Cloudflare R2 / AWS S3 Blob)  │
                                                                    └────────────────────────────────┘
```

---

## 2. Frontend Architecture (React + Vite)

### 2.1 Core Technology Choices
- **Framework:** React 18 with Vite for instantaneous Hot Module Replacement (HMR) and optimized rollup production bundles.
- **Routing:** React Router v6 configured with full Single Page Application client-side routing.
- **Styling:** Tailwind CSS configured with a tailored Coastal Luxury palette.
- **HTTP Client:** Axios configured with centralized request/response interceptors and bearer token injection.
- **State & Services:** Centralized `authService` and `apiClient` decoupled from individual UI components.
- **Icons:** Lucide React icons.

### 2.2 Coastal Luxury Visual Theme
The UI adopts a serene coastal palette reflecting the resort's beachfront identity:
- **Sand (`#F4EBDD`):** Warm neutral accents, card headers, borders.
- **Ivory (`#FAF8F2`):** Primary canvas background, clean card bodies.
- **Seafoam (`#8DBFC0`):** Success indicators, badges, active states.
- **Ocean (`#245B68`):** Primary branding, navigation bars, prominent buttons.
- **Driftwood (`#B89570`):** Secondary metadata, dividers, subtle borders.

### 2.3 Brand Asset Preservation
- The resort's authentic logo is respected. No artificial or mock brand logos are introduced.
- Asset staging directories are established at `frontend/public/assets/logo/` and `frontend/src/assets/logo/`.
- Food menus are strictly text-only; no unnecessary food images are loaded.

### 2.4 Vercel Deployment Architecture
- **Build Output:** Standard `dist/` directory produced by `npm run build`.
- **SPA Rewrites (`vercel.json`):**
  ```json
  {
    "rewrites": [
      {
        "source": "/(.*)",
        "destination": "/index.html"
      }
    ]
  }
  ```
  This guarantees that direct navigation or browser refreshes on routes such as `/dashboard`, `/billing/new`, or `/history` do not throw 404 errors on Vercel's edge network.
- **API URL Injection:** Configured via `VITE_API_BASE_URL`. Hardcoded localhost strings are strictly forbidden in production builds.

---

## 3. Backend Architecture (FastAPI + SQLAlchemy 2.0)

### 3.1 Framework & Core Engine
- **Framework:** FastAPI running on Starlette and Pydantic v2.
- **ASGI Server:** Uvicorn with high-throughput event loops.
- **ORM & Data Layer:** SQLAlchemy 2.0 with type annotations, declarative mapping, and explicit connection pooling.
- **Schema Validation:** Pydantic v2 with strict validation and response modeling.
- **Database Migrations:** Alembic version-controlled schema migrations.
- **PDF Generation Engine:** ReportLab native Python engine for backend-generated vector invoices.

### 3.2 Modular Code Organization
```
backend/
├── app/
│   ├── api/
│   │   ├── deps.py          # Dependency injection (get_db, get_current_admin)
│   │   └── routes/          # Thin API route controllers
│   │       ├── auth.py      # /api/v1/auth (login, me, logout)
│   │       ├── health.py    # /health and /api/v1/health
│   │       ├── rooms.py     # /api/v1/rooms
│   │       ├── guests.py    # /api/v1/guests
│   │       ├── stays.py     # /api/v1/stays
│   │       ├── menu.py      # /api/v1/menu
│   │       ├── orders.py    # /api/v1/orders
│   │       ├── payments.py  # /api/v1/payments
│   │       ├── invoices.py  # /api/v1/invoices
│   │       └── settings.py  # /api/v1/settings
│   ├── core/                # config.py, security.py (bcrypt, JWT)
│   ├── database/            # session.py, base.py
│   ├── models/              # SQLAlchemy 2.0 models (12 core entities)
│   ├── schemas/             # Pydantic schemas (request/response validation)
│   ├── scripts/             # create_admin.py (secure initial owner setup)
│   ├── services/            # auth_service.py and business logic
│   └── main.py              # FastAPI app, CORS, error handlers, 0.0.0.0:$PORT runner
├── migrations/              # Alembic revisions (0001_initial_schema)
├── tests/                   # Pytest test suite (18 unit tests passing)
├── alembic.ini              # Alembic database configuration
├── requirements.txt         # Locked production dependencies
└── .env.example             # Backend environment documentation
```

### 3.3 Render Web Service Compatibility
- **Process Binding:** Binds strictly to `0.0.0.0`.
- **Dynamic Port:** Reads dynamic `$PORT` environment variable provided by Render:
  ```bash
  uvicorn app.main:app --host 0.0.0.0 --port $PORT
  ```
- **Zero-Downtime Health Check Probe:** The `/health` endpoint serves as Render's health probe, returning `200 OK` and database connectivity diagnostics without exposing sensitive credentials.

---

## 4. Database Strategy & PostgreSQL Schema

### 4.1 Database Models
The database contains 12 core tables designed specifically for room-based billing:

1. **`users` (Admin):** `id`, `username`, `email`, `password_hash`, `is_active`, `created_at`, `updated_at`.
2. **`rooms`:** `id`, `room_number` (unique), `default_package_price`, `is_active`, `notes`, `created_at`, `updated_at`.
3. **`guests`:** `id`, `full_name`, `mobile_number`, `email`, `created_at`, `updated_at`.
4. **`stays`:** `id`, `invoice_number` (unique), `room_id`, `guest_id`, `check_in_at`, `check_out_at`, `number_of_guests`, `package_description`, `package_amount`, `subtotal`, `discount_amount`, `tax_amount`, `total_amount`, `amount_paid`, `balance_due`, `status`, `notes`, `created_at`, `updated_at`.
   - **Partial Unique Index (`uq_active_stay_per_room`):** Enforces that a room can have at most ONE stay with `status = 'active'` at any given moment.
5. **`menu_categories`:** `id`, `name` (unique), `is_active`, `created_at`, `updated_at`.
6. **`menu_items`:** `id`, `category_id`, `name`, `description`, `current_price`, `is_available`, `created_at`, `updated_at`.
7. **`orders`:** `id`, `stay_id`, `order_number`, `status`, `notes`, `created_at`, `updated_at`.
8. **`order_items`:** `id`, `order_id`, `menu_item_id`, `item_name_snapshot`, `unit_price_snapshot`, `quantity`, `line_total`, `status`, `cancellation_reason`, `created_at`, `updated_at`.
   - **Historical Snapshot Rule:** Unit price and item name are duplicated at order time. Subsequent menu price changes never alter past order items or closed bills.
9. **`payments`:** `id`, `stay_id`, `amount`, `payment_method` (`cash`, `upi`, `card`), `transaction_reference`, `payment_type` (`advance`, `regular`, `refund`), `notes`, `created_at`.
10. **`discounts`:** `id`, `stay_id`, `discount_type`, `discount_value`, `discount_amount`, `reason`, `created_at`.
11. **`resort_settings`:** `id`, `resort_name`, `contact_number`, `email`, `address`, `logo_url`, `currency`, `invoice_prefix`, `tax_enabled`, `tax_percentage`, `created_at`, `updated_at`.
12. **`audit_logs`:** `id`, `admin_id`, `entity_type`, `entity_id`, `action`, `old_values`, `new_values`, `reason`, `created_at`.

### 4.2 Financial Precision Standard
- All monetary columns (`package_amount`, `subtotal`, `total_amount`, `amount_paid`, `balance_due`, `unit_price_snapshot`, `line_total`, `amount`) use PostgreSQL `Numeric(10, 2)` mapped to Python `Decimal`.
- Floating-point calculations for currency are strictly forbidden.

### 4.3 Database Migrations with Alembic
Migrations are version-controlled and applied via Alembic:
```bash
# Check current migration revision
alembic current

# Apply all migrations to the latest revision
alembic upgrade head

# Rollback one migration revision
alembic downgrade -1
```

---

## 5. Admin Authentication & Security Architecture

### 5.1 Password Hashing & Secret Verification
- Admin passwords are hashed with `bcrypt` (via `passlib.context.CryptContext`).
- Authentication requests validate credentials safely without revealing whether the username or password specifically was incorrect (anti-enumeration defense).

### 5.2 JWT Access Tokens
- On successful login, the backend issues an HMAC-SHA256 signed JWT containing the admin user's ID as the subject (`sub`), issued timestamp (`iat`), and expiration timestamp (`exp`).
- Token expiration is configurable via `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` (default: 720 minutes / 12 hours).

### 5.3 Initial Admin Account Creation
To prevent unauthorized public admin registration, admin accounts cannot be created via an unauthenticated web endpoint. Instead, the resort owner initializes their account via the CLI script:
```bash
# Interactive setup
python -m app.scripts.create_admin

# Or using environment variables
ADMIN_USERNAME=admin ADMIN_EMAIL=admin@ranesresort.com ADMIN_PASSWORD=secret python -m app.scripts.create_admin
```

### 5.4 Token Storage Security Analysis
- The frontend stores the JWT in `sessionStorage` (with `localStorage` fallback) and transmits it in the `Authorization: Bearer <token>` header.
- **Trade-off Analysis:** While HttpOnly cookies protect against cross-site scripting (XSS), cross-origin deployments (Vercel on `.vercel.app` communicating with Render on `.onrender.com`) face strict third-party cookie restrictions in modern browsers (Safari ITP, Chrome Privacy Sandbox). The Bearer header with session-bound storage provides dependable cross-origin REST communication with minimal attack surface.

---

## 6. Ephemeral Disk & Permanent PDF Storage Strategy

- **Challenge:** Render Web Service containers run on ephemeral filesystems. Any PDF stored on local disk is lost upon service redeployment or scaling.
- **Solution:**
  1. ReportLab generates vector invoices dynamically in memory as binary byte streams (`io.BytesIO`).
  2. For permanent historical record keeping, finalized PDF invoice streams are uploaded to an S3-compatible cloud object store (e.g., **Cloudflare R2** with zero egress fees or AWS S3).
  3. The permanent object storage key and checksum are persisted in PostgreSQL.
