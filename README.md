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



## Future Scope
- **Supabase Migration:** Simply switch the connection string to a Supabase Postgres instance.
- **Offline Mode:** Implement PWA caching for offline sales and sync when connections resume.
- **Barcode Scanner Integration:** Expand POS hook listeners to capture keyboard scanner buffers instantly.
