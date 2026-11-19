# Rane's Resort • Room-Based Billing & Invoice Management System

A dedicated, production-ready billing and invoice management application built for **Rane's Resort**, a beachside cottage retreat. Designed with a custom **Coastal Luxury** aesthetic, the application provides high-precision room stay tracking, running bills, food order recording, split payments, and native PDF invoice generation.

---

## 1. System Overview & Technology Stack

| Layer | Technology | Key Libraries / Modules | Deployment Target |
| :--- | :--- | :--- | :--- |
| **Frontend** | React 18, Vite 5 | Tailwind CSS, React Router v6, Axios, Lucide Icons | **Vercel** |
| **Backend** | Python 3.9+, FastAPI | Uvicorn, SQLAlchemy 2.0, Pydantic v2, Alembic, Passlib, ReportLab | **Render Web Service** |
| **Database** | PostgreSQL | Managed PostgreSQL, SSL connection pooling, Alembic migrations | **Render / Supabase / Neon** |
| **Security** | JWT + Bcrypt | Single-admin authentication, bearer token authorization | Cross-origin safe |
| **File Storage** | Ephemeral / Object Storage | In-memory streaming (ReportLab), S3/Cloudflare R2 archival | **Cloudflare R2 / AWS S3** |

---

## 2. Prerequisites & Required Software

Make sure your machine has the following tools installed:
- **Node.js**: v18.0.0 or later (v20+ recommended)
- **npm**: v9.0.0 or later
- **Python**: v3.9 or later (v3.10+ recommended)
- **PostgreSQL**: (Optional for local testing; SQLite / local PostgreSQL)
- **Git**

---

## 3. Project Directory Structure

```
.
├── frontend/                     # React + Vite application (Vercel target)
│   ├── public/assets/logo/       # Staging area for official resort logo
│   ├── src/
│   │   ├── assets/               # Brand assets and styling
│   │   ├── components/common/    # Reusable components (BrandLogo, Button, Modal, Card...)
│   │   ├── data/                 # Mock catalogs (menu, rooms, invoices, dashboard)
│   │   ├── layouts/              # MainLayout, Sidebar, Header (responsive shell)
│   │   ├── pages/                # Modules: Login, Dashboard, NewBilling, Menu, History, Settings
│   │   ├── routes/               # AppRoutes.jsx (React Router v6 SPA routes)
│   │   ├── services/             # api.js (Axios client) and authService.js (JWT management)
│   │   ├── styles/               # index.css (Coastal Luxury theme)
│   │   ├── App.jsx               # Root application wrapper
│   │   └── main.jsx              # DOM entry point
│   ├── vercel.json               # Vercel SPA routing and build configuration
│   ├── vite.config.js            # Vite configuration
│   ├── tailwind.config.js        # Coastal Luxury color palette configuration
│   ├── package.json              # Frontend dependencies
│   ├── .env.example              # Frontend environment reference
│   └── .env                      # Local frontend environment variables
│
├── backend/                      # FastAPI application (Render target)
│   ├── app/
│   │   ├── api/
│   │   │   ├── deps.py           # Dependency injection (get_db, get_current_admin)
│   │   │   └── routes/           # Route controllers (auth, rooms, guests, stays, menu, etc.)
│   │   ├── core/                 # config.py, security.py (JWT signing, bcrypt hashing)
│   │   ├── database/             # session.py (SQLAlchemy 2.0 engine) and base.py
│   │   ├── models/               # SQLAlchemy 2.0 models (12 core entities)
│   │   ├── schemas/              # Pydantic schemas (validation and serialization)
│   │   ├── scripts/              # create_admin.py (secure initial owner setup CLI)
│   │   ├── services/             # auth_service.py and business logic
│   │   └── main.py               # FastAPI entry point, CORS middleware & 0.0.0.0:$PORT runner
│   ├── migrations/               # Alembic database migrations (0001_initial_schema)
│   ├── tests/                    # Pytest test suite (18 unit tests)
│   ├── alembic.ini               # Alembic configuration
│   ├── pytest.ini                # Pytest configuration
│   ├── requirements.txt          # Production Python dependencies
│   └── .env.example              # Backend environment reference
│
├── docs/
│   └── architecture.md           # In-depth architectural & business rules specification
│
├── .gitignore                    # Version control ignore rules
└── README.md                     # Setup guide and documentation
```

---

## 4. Local Development Setup

### 4.1 Frontend Setup

1. Open your terminal and navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure your local environment variables:
   ```bash
   cp .env.example .env
   ```
   *By default, `VITE_API_BASE_URL` is set to `http://localhost:8000`.*

4. Start the Vite development server:
   ```bash
   npm run dev
   ```
   The frontend will be accessible at: `http://localhost:5173`

5. Verify the production build:
   ```bash
   npm run build
   ```

---

### 4.2 Backend Setup

1. Open a new terminal tab and navigate to the `backend` directory:
   ```bash
   cd backend
   ```

2. Create and activate a Python virtual environment:
   ```bash
   # On macOS/Linux:
   python3 -m venv venv
   source venv/bin/activate

   # On Windows:
   python -m venv venv
   venv\Scripts\activate
   ```

3. Install dependencies:
   ```bash
   pip install --upgrade pip
   pip install -r requirements.txt
   ```

4. Configure your local environment:
   ```bash
   cp .env.example .env
   ```

5. Run database migrations:
   ```bash
   alembic upgrade head
   ```

6. Create your initial resort administrator account:
   ```bash
   # Interactive prompt:
   python -m app.scripts.create_admin

   # Or via environment variables:
   ADMIN_USERNAME=admin ADMIN_EMAIL=admin@ranesresort.com ADMIN_PASSWORD=your_secure_password python -m app.scripts.create_admin
   ```

7. Start the FastAPI development server:
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```
   The backend will be live at: `http://localhost:8000`  
   Interactive OpenAPI documentation: `http://localhost:8000/docs`

---

## 5. Running Automated Backend Tests

The backend test suite uses Pytest with an isolated in-memory test database, verifying models, constraints, password hashing, and authentication endpoints without requiring an active PostgreSQL instance:

```bash
cd backend
./venv/bin/pytest -v
```

Expected output:
```
tests/test_auth.py::test_password_hashing PASSED
tests/test_auth.py::test_jwt_creation_and_decoding PASSED
tests/test_auth.py::test_login_success_with_username PASSED
tests/test_auth.py::test_login_success_with_email PASSED
tests/test_auth.py::test_login_invalid_password PASSED
tests/test_auth.py::test_login_nonexistent_user PASSED
tests/test_auth.py::test_current_admin_me_endpoint_authorized PASSED
tests/test_auth.py::test_current_admin_me_endpoint_unauthorized PASSED
tests/test_auth.py::test_current_admin_me_endpoint_invalid_token PASSED
tests/test_auth.py::test_logout_endpoint PASSED
tests/test_health.py::test_health_endpoint PASSED
tests/test_health.py::test_api_v1_health_endpoint PASSED
tests/test_health.py::test_root_endpoint PASSED
tests/test_models.py::test_room_and_guest_creation PASSED
tests/test_models.py::test_stay_model_relationships_and_decimal_precision PASSED
tests/test_models.py::test_duplicate_active_stay_constraint PASSED
tests/test_models.py::test_order_items_historical_snapshot_pricing PASSED
tests/test_models.py::test_payments_and_discounts_recorded PASSED

============================== 18 passed in 2.80s ==============================
```

---

## 6. How the Frontend and Backend Communicate

1. **Central Axios API Client (`frontend/src/services/api.js`):**
   - Injects `VITE_API_BASE_URL`.
   - Interceptors automatically attach `Authorization: Bearer <token>` to protected requests.
   - Centralizes error handling and automatic session cleanup on `401 Unauthorized`.
2. **Authentication Service (`frontend/src/services/authService.js`):**
   - Dispatches login requests to `POST /api/v1/auth/login`.
   - Stores JWT access token in `sessionStorage` (with `localStorage` fallback) to keep session management secure and cross-origin compliant.
   - Retrieves active administrator details via `GET /api/v1/auth/me`.
3. **CORS Policy:**
   - FastAPI enforces allowed origins using `CORSMiddleware`. In production, set `CORS_ORIGINS` to your deployed Vercel domain (`https://*.vercel.app`).

---

## 7. Production Deployment Guide

### 7.1 Frontend Deployment on Vercel

1. Push your repository to GitHub.
2. In the [Vercel Dashboard](https://vercel.com), click **"Add New Project"** and import the repository.
3. Configure settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Set Environment Variables:
   - `VITE_API_BASE_URL`: `https://your-backend-app.onrender.com`
5. Click **Deploy**.

---

### 7.2 Backend Deployment on Render

1. In the [Render Dashboard](https://render.com), create a **New Web Service**.
2. Connect your repository and configure settings:
   - **Name**: `ranes-resort-backend`
   - **Root Directory**: `backend`
   - **Environment**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/health`
3. Add Environment Variables:
   - `APP_ENV`: `production`
   - `PORT`: *(Render automatically injects this)*
   - `DATABASE_URL`: *(Your Render PostgreSQL Internal or External Connection URL)*
   - `JWT_SECRET_KEY`: *(Generate a secure random string with: `openssl rand -hex 32`)*
   - `JWT_ACCESS_TOKEN_EXPIRE_MINUTES`: `720`
   - `PASSWORD_HASH_ALGORITHM`: `bcrypt`
   - `CORS_ORIGINS`: `https://your-resort-app.vercel.app`
   - `FRONTEND_URL`: `https://your-resort-app.vercel.app`
4. Click **Create Web Service**.

---

### 7.3 Applying Migrations & Setting Up Initial Admin on Render

Once your Render Web Service and PostgreSQL database are provisioned:
1. Open the Render Web Service **Shell** tab.
2. Apply the Alembic migration:
   ```bash
   alembic upgrade head
   ```
3. Initialize the resort owner account:
   ```bash
   python -m app.scripts.create_admin
   ```
# rane-s_resort_billing
