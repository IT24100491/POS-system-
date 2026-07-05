# Enterprise Point of Sale (POS) System

A robust, portfolio-ready full-stack Point of Sale (POS) and inventory management system designed as a modern SaaS dashboard. Built with a responsive, glassmorphic layout (blue-white-dark gray palette) and clean modular architecture.

---

## Technical Stack

### Frontend
- **Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS (v4)
- **State & Fetching:** TanStack Query (React Query) & Axios
- **Forms & Validation:** React Hook Form & Zod
- **Animations:** Framer Motion
- **Icons:** Lucide React

### Backend
- **Core:** Python 3.13 + FastAPI
- **Database ORM:** SQLAlchemy 2.0 (async driver `asyncpg`)
- **Schema Validation:** Pydantic v2
- **Database Migrations:** Alembic
- **Security:** JWT token auth & `bcrypt` password hashing

### Database & Infra
- **Primary:** PostgreSQL 16 (designed for easy migration to Supabase)
- **Containerization:** Docker & Docker Compose

---

## System Architecture

The project follows **Clean Architecture** and the **Repository Pattern** to maintain strict separation of concerns, decoupling database calls from core business services:

```
+-------------------------------------------------------------+
|                         FRONTEND                            |
|       React 19 View / Pages (POS, CRM, Reports, Catalog)    |
+------------------------------+------------------------------+
                               | (Axios REST Requests)
                               v
+-------------------------------------------------------------+
|                         BACKEND                             |
|                                                             |
|   +-----------------------------------------------------+   |
|   |                   API Routers                       |   |
|   |         (Receives payloads & checks JWT Auth)       |   |
|   +--------------------------+--------------------------+   |
|                              |                              |
|                              v                              |
|   +-----------------------------------------------------+   |
|   |                  Service Layer                      |   |
|   |           (Core transactional business rules)       |   |
|   +--------------------------+--------------------------+   |
|                              |                              |
|                              v                              |
|   +-----------------------------------------------------+   |
|   |                Repository Layer                     |   |
|   |         (Decoupled database query commands)         |   |
|   +--------------------------+--------------------------+   |
+------------------------------|------------------------------+
                               | (SQLAlchemy Asyncpg)
                               v
+-------------------------------------------------------------+
|                        DATABASE                             |
|                  PostgreSQL 16 Engine                       |
+-------------------------------------------------------------+
```

---

## Project Structure

```
├── docker-compose.yml       # Production/development docker runner
├── .env                     # Local environment settings
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI application initialization
│   │   ├── api/             # API v1 routes & authentication dependencies
│   │   ├── core/            # Security hashers, logging, global errors
│   │   ├── database/        # Async engine sessions & seeding scripts
│   │   ├── models/          # SQLAlchemy base schemas
│   │   ├── schemas/         # Pydantic validation rules
│   │   ├── repositories/    # Abstract query layers
│   │   └── services/        # Service executors (e.g. checkout, refund)
│   ├── Dockerfile
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── main.tsx
    │   ├── App.tsx          # Wrapper providers setup
    │   ├── index.css        # Tailwind directives and print receipts CSS
    │   ├── layouts/         # Dashboard layout, sidebar drawer
    │   ├── routes/          # Protected security route guards
    │   ├── types/           # TypeScript domains typings
    │   ├── context/         # AuthContext session handlers
    │   ├── services/        # Axios API clients
    │   └── pages/           # POS, Dashboard, Catalog, CRM, Reports
    ├── Dockerfile
    └── nginx.conf           # Serves static Vite builds with client routing
```

---

## Installation & Launch

### Option 1: Docker (Recommended)
You can launch the entire ecosystem (Frontend, Backend, PostgreSQL database) with a single command:

1. Clone this repository to your machine.
2. In the project root, run:
   ```bash
   docker compose up --build
   ```
3. Once running:
   - **Frontend Dashboard:** Access at [http://localhost](http://localhost)
   - **FastAPI API Swagger Docs:** Access at [http://localhost:8000/docs](http://localhost:8000/docs)
   - **PostgreSQL Database:** Bound internally on port `5432`

### Option 2: Running Locally

#### Backend Setup
1. Move to the backend folder:
   ```bash
   cd backend
   ```
2. Create a virtual environment and activate it:
   ```bash
   python -m venv venv
   # Windows
   .\venv\Scripts\activate
   # macOS/Linux
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure database settings in `.env` (ensure a local Postgres database is running or point to a container) and start FastAPI:
   ```bash
   uvicorn app.main:app --reload
   ```

#### Frontend Setup
1. Move to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Launch Vite development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Default Seeding Credentials
During the initial startup, the backend automatically tables the schemas and seeds the system with sample data. You can log in using:

* **Administrator Profile:**
  - **Email:** `admin@pos.com`
  - **Password:** `AdminPassword123!`
* **Cashier Profile:**
  - **Email:** `cashier@pos.com`
  - **Password:** `CashierPassword123!`

---

## Core API Documentation

All routes expect header `Authorization: Bearer <JWT_TOKEN>` except login.

### Authentication
- `POST /api/v1/auth/login` - Authenticate email and password. Returns JWT token and role.
- `GET /api/v1/auth/me` - Fetch logged in user profile.
- `PUT /api/v1/auth/me` - Update user profile.
- `PUT /api/v1/auth/change-password` - Change password.
- `POST /api/v1/auth/register` - Create user cashier/admin (Admin only).

### Products & Categories
- `GET /api/v1/products` - Retrieve list of products (supports search, categories, low stock alerts).
- `POST /api/v1/products` - Create new product in catalog (Admin only).
- `PUT /api/v1/products/{id}` - Update product attributes (Admin only).
- `DELETE /api/v1/products/{id}` - Delete product (Admin only).
- `GET /api/v1/categories` - List categories.
- `POST /api/v1/categories` - Create category (Admin only).

### Customers
- `GET /api/v1/customers` - Search/list loyalty customers.
- `POST /api/v1/customers` - Register a customer.
- `GET /api/v1/customers/{id}/history` - Retrieve customer purchase ledger.

### Checkout Orders
- `POST /api/v1/orders` - Complete checkout. Validates stock, deducts inventory, saves payment, returns printable receipt meta.
- `GET /api/v1/orders` - View transaction history list (supports date filters and query terms).
- `POST /api/v1/orders/{id}/refund` - Refund order and returns items back to stock.

### Inventory Control
- `POST /api/v1/inventory/adjust` - Manual stock additions or write-offs (Admin/Cashier, audits log).
- `GET /api/v1/inventory/logs` - Retrieve stock transaction logs.

### Reporting
- `GET /api/v1/reports/stats` - Fetch aggregate revenue cards and top-selling product details (Admin only).
- `GET /api/v1/reports/chart` - Daily/Weekly/Monthly revenue chart data (Admin only).
- `GET /api/v1/reports/export/csv` - Stream sales history as a CSV file (Admin only).
- `GET /api/v1/reports/export/excel` - Stream sales history as an Excel spreadsheet (Admin only).

---

## Future Scope
- **Supabase Migration:** Simply switch the connection string to a Supabase Postgres instance.
- **Offline Mode:** Implement PWA caching for offline sales and sync when connections resume.
- **Barcode Scanner Integration:** Expand POS hook listeners to capture keyboard scanner buffers instantly.
