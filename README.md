# Dokinta — Doctor Consultation Booking Platform

**Dokinta** is a full-stack doctor discovery and consultation booking platform built for the **TECH4YOUTH Full-Stack Web Development Capstone (Project 3: Appointment Booking Platform)**. It connects patients with admin-verified doctors for in-person and online consultations while enforcing strict server-side and MySQL-level conflict prevention.

---

## Live Deployment URLs

- **Frontend (Vercel):** `<add-your-vercel-url-after-deploy>`
- **Backend API (Render):** `<add-your-render-url-after-deploy>/api/v1`
- **API Health Check:** `<add-your-render-url-after-deploy>/api/v1/health`

---

## Key Features

### Public Discovery
- Search and filter **admin-verified doctors** (`/doctors`) by keyword, medical specialty, city, consultation mode (`in_person`, `online`, `both`), fee range, open slot availability, and sort order.
- Browse and compare **consultation services** (`/services`) with transparent durations and fees.
- Responsive Light & Dark theme toggle (`Outfit` typography, Tailwind CSS v4 OKLCH tokens).

### Patient Portal (`/patient/*`)
- Register/sign in with `bcrypt`-hashed passwords and Bearer JWT authentication.
- View real-time available slots grouped by date and book consultations atomically.
- Track upcoming and past appointments, access doctor-provided online meeting links, and cancel bookings up to **2 hours** before start time (automatically releasing future slots).

### Doctor Portal (`/doctor/*`)
- Complete doctor profile onboarding (medical license, qualifications, clinic details, and M:N specialties).
- Create, edit, and activate/deactivate consultation services and pricing.
- Manage availability with single slots **or** a **Bulk Slot Generator** (blocks past and overlapping slots automatically).
- Confirm pending requests (attaching optional online meeting URLs), mark consultations completed, or cancel bookings, plus view SQL-aggregated dashboard KPIs.

### Admin Portal (`/admin/*`)
- Seeded system administrator account (admin cannot be publicly self-registered).
- Platform-wide SQL aggregation overview (`COUNT`, `SUM`, `AVG` across users, doctors, appointments, and completed fee volume).
- Doctor verification queue (`pending` → `verified` / `suspended`), canonical medical specialties CRUD, user activation/deactivation, and appointment oversight.

### Conflict-Prevention & Data Integrity
- **Atomic MySQL Booking Transaction:** Locks the target `availability_slots` row with `SELECT ... FOR UPDATE`, checks future time, verified active doctor, active service/mode match, and cross-doctor patient time overlaps before booking.
- **Database Unique Guard:** Stored generated column `active_slot_id` (`IF(status IN ('pending','confirmed'), availability_slot_id, NULL)`) with a `UNIQUE` index prevents double-booking at the MySQL engine level while allowing re-booking after cancellations.
- **Non-1 `AUTO_INCREMENT` Offsets:** Sensitive tables (`users`, `provider_profiles`, `services`, `availability_slots`, `appointments`) start at non-round offsets so sequential IDs do not casually expose record counts.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Axios, TanStack Query, Zod, Lucide Icons |
| **Backend** | Node.js, Express.js, TypeScript, Drizzle ORM (`mysql2`), Zod, `bcrypt`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit` |
| **Database** | MySQL 8 (InnoDB, 7 normalized tables, foreign keys, `CHECK` & `UNIQUE` constraints, composite indexes) |
| **Quality & Testing** | ESLint, Prettier, Vitest, Supertest, Postman v2.1 Collection |
| **Deployment** | Vercel (`frontend/`), Render (`backend/`), Aiven Free MySQL / Railway MySQL |

Every architectural choice and trade-off is logged in [DECISIONS.md](./DECISIONS.md).

---

## Project Structure

```text
dokinta/
├── backend/
│   ├── drizzle/                  # Plain readable MySQL SQL migrations + Drizzle journal
│   ├── src/
│   │   ├── config/               # Fail-fast Zod env loader & domain constants
│   │   ├── controllers/          # Thin HTTP request/response handlers
│   │   ├── db/                   # MySQL pool, Drizzle schema, migrate.ts, seed.ts
│   │   ├── errors/               # Typed AppError hierarchy
│   │   ├── middleware/           # Auth, RBAC, Zod validation, rate limiter, error handler
│   │   ├── repositories/         # Isolated Drizzle/MySQL queries & SQL aggregations
│   │   ├── routes/               # Express /api/v1 routers
│   │   ├── services/             # Business rules, ownership checks & booking transactions
│   │   ├── utils/                # bcrypt, JWT, pagination, slugs, asyncHandler
│   │   └── validators/           # Zod request validation schemas
│   └── tests/                    # Vitest + Supertest auth, RBAC, conflict & cancellation tests
├── frontend/
│   ├── src/
│   │   ├── api/                  # Centralized Axios client & domain endpoint wrappers
│   │   ├── components/           # Shared UI primitives & <ProtectedRoute> guard
│   │   ├── context/              # AuthContext & ThemeContext
│   │   ├── features/             # Feature-organised pages (auth, doctors, services, portals)
│   │   ├── layouts/              # PublicLayout & responsive DashboardLayout
│   │   ├── types/                # TypeScript API DTOs
│   │   └── utils/                # Formatting, role routing & cutoff helpers + tests
│   └── vercel.json               # SPA route rewrites for Vercel
├── docs/
│   ├── project-proposal.md       # Capstone proposal & scope
│   ├── wireframes-and-ux.md      # UX flows & responsive wireframes
│   ├── database-erd.md           # Mermaid ERD & integrity rules
│   ├── api-contract.md           # Full /api/v1 REST endpoint reference
│   ├── presentation-checklist.md # Live evaluation & SQL defense guide
│   └── dokinta.postman_collection.json
├── DECISIONS.md                  # Architecture Decision Records (ADR-000 to ADR-021)
├── render.yaml                   # Render deployment blueprint for backend/
└── README.md
```

---

## Local Setup & Running

### Prerequisites
- **Node.js 20+** and **npm**
- A running **MySQL 8** database (local MySQL or cloud MySQL such as Aiven Free Tier / Railway)

### 1. Configure & Run the Backend (`backend/`)
```bash
cd backend
cp .env.example .env
```
Edit `backend/.env` with your MySQL credentials and a 32+ character `JWT_SECRET`:
```env
NODE_ENV=development
PORT=5000
CORS_ORIGIN=http://localhost:5173
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=dokinta_db
DB_SSL=false
JWT_SECRET=replace-with-a-strong-random-secret-at-least-32-chars
JWT_EXPIRES_IN=24h
```
Create the empty database in MySQL (e.g., `CREATE DATABASE dokinta_db;`), then install, migrate, seed, and start:
```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```
The API starts at `http://localhost:5000/api/v1` (health check: `GET /api/v1/health`).

**Seeded Demo Accounts (created by `npm run db:seed`):**
- **Admin:** `admin@dokinta.health` / `ChangeMeAdmin123!` (configurable in `.env`)
- **Verified Doctor 1:** `amara.okafor@dokinta.health` / `DoctorDemo123!`
- **Verified Doctor 2:** `ibrahim.musa@dokinta.health` / `DoctorDemo123!`
- **Patient:** `patient.demo@dokinta.health` / `PatientDemo123!`

### 2. Configure & Run the Frontend (`frontend/`)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Testing & Verification

### Automated Tests, Lint & Typecheck
```bash
# Backend
cd backend
npm run typecheck
npm run lint
npm run build
npm run test

# Frontend
cd frontend
npm run typecheck
npm run lint
npm run test
npm run build
```

### Postman API Verification
Import [`docs/dokinta.postman_collection.json`](./docs/dokinta.postman_collection.json) into Postman, set `baseUrl` (`http://localhost:5000/api/v1` or your deployed Render URL), and run the collection sequentially to verify health, admin doctor verification, bulk slots, atomic booking, `409 SLOT_ALREADY_BOOKED` double-booking rejection, confirmation, and cancellation slot release.

---

## Deployment Guide (Vercel + Render + Aiven/Railway MySQL)

1. **MySQL Database (Aiven Free MySQL or Railway):**
   - Create a MySQL 8 service and note `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`.
   - From `backend/`, run `npm run db:migrate` and `npm run db:seed` pointed at your cloud MySQL credentials with `DB_SSL=true`.
2. **Backend API (Render):**
   - Connect your GitHub repo on Render (uses root [`render.yaml`](./render.yaml) with `rootDir: backend`).
   - Set environment variables: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, `JWT_SECRET`, and `CORS_ORIGIN=https://<your-vercel-app>.vercel.app`.
   - Confirm `GET https://<your-render-service>.onrender.com/api/v1/health` returns `database: "up"`.
3. **Frontend (Vercel):**
   - Import the GitHub repo in Vercel with **Root Directory** set to `frontend`.
   - Set `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api/v1`.
   - Deploy (`frontend/vercel.json` handles React Router SPA fallbacks automatically).

---

## Screenshots

### Patient Appointments Portal (`/patient/appointments`)
![Dokinta Patient Appointments Portal](./docs/screenshots/patient-appointments.png)

### Admin User Directory (`/admin/users`)
![Dokinta Admin User Directory](./docs/screenshots/admin-users.png)

> Add additional screenshots from your live Vercel/Render deployment in `docs/screenshots/` before final submission (e.g., Landing/Search, Doctor Detail & Slot Picker, Doctor Dashboard & Bulk Slot Generator, and a passing Postman run).

---

## Third-Party Libraries & Acknowledgements

- **UI & Icons:** [Tailwind CSS v4](https://tailwindcss.com/), [Lucide React](https://lucide.dev/), [Google Fonts — Outfit](https://fonts.google.com/specimen/Outfit)
- **React Ecosystem:** [React](https://react.dev/), [React Router](https://reactrouter.com/), [TanStack Query](https://tanstack.com/query), [Axios](https://axios-http.com/), [Vite](https://vite.dev/)
- **Backend & Data:** [Express.js](https://expressjs.com/), [Drizzle ORM](https://orm.drizzle.team/), [mysql2](https://sidorares.github.io/node-mysql2/), [Zod](https://zod.dev/), [bcrypt](https://github.com/kelektiv/node.bcrypt.js), [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken), [Helmet](https://helmetjs.github.io/), [express-rate-limit](https://express-rate-limit.mintlify.app/)
- **Testing & Quality:** [Vitest](https://vitest.dev/), [Supertest](https://github.com/ladjs/supertest), [ESLint](https://eslint.org/), [Prettier](https://prettier.io/)
