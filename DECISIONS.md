# Dokinta — Architecture & Project Decision Log

> **How to use this file:** Every major stack, architecture, database, API, UI, and deployment decision must be discussed with the developer (one question at a time, with recommended options and trade-offs) and logged here **before** implementing the corresponding phase. Once recorded as `Approved`, all agents must follow these choices consistently unless explicitly revised here.

## Decision Gates Overview

| Gate | Focus Area | Status |
| :--- | :--- | :--- |
| **Gate 1** | Stack & Tooling Foundation (Language, Styling, Backend, ORM/DB Driver, Validation, Linting, Testing, Repo Layout) | `Approved` |
| **Gate 2** | Domain Scope, Roles & Business Rules (MVP vs. Stretch, Consultation Modes, Slot, Cancellation & Conflict Rules) | `Approved` |
| **Gate 3** | MySQL Database Schema & Models (Tables, Columns, Keys, Constraints, Indexes, Transactions) | `Approved` |
| **Gate 4** | REST API Contract & Security (Routes, JSON Envelopes, Error Format, JWT/Auth Flow, Pagination/Filtering) | `Approved` |
| **Gate 5** | Frontend Architecture & UX (Pages, Routing, Component Structure, State/API Client, Responsive & UI States) | `Approved` |
| **Gate 6** | Verification, Documentation & Deployment (Critical Automated Tests, Postman Plan, Hosting, Env Vars) | `Approved` |

---

## Pre-Agreed Project Foundations

### ADR-000: Project Identity, Governance & Build Order
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:**
  - Application name: **Dokinta** (TECH4YOUTH Capstone Project 3 — Appointment Booking Platform for Doctor Consultations).
  - Governance model: Phase-by-phase decision gates recorded in `DECISIONS.md`; developer approval required before coding each phase.
  - Stack policy: Handbook core (**React**, **Node.js/Express**, **MySQL**) as safe default, with opt-in modern tooling (e.g., TypeScript, Tailwind CSS, Drizzle ORM) evaluated transparently with trade-offs.
  - Build order: **Contract-first / Bottom-up** (Schema → Backend API → Frontend).
  - Commenting style: **Structured intent & flow comments** (file headers, JSDoc on exports, inline "why" comments on non-obvious logic).
  - Maintainability level: **Pragmatic production standards** (layered backend, feature-organised frontend, centralized error handling, schema validation, ESLint + Prettier, targeted automated tests on critical flows).
- **Rationale:** Ensures full capstone grading alignment while keeping the developer actively in control and producing a codebase that is easy to understand, debug, and maintain independently.

### ADR-001: Programming Language (Frontend & Backend)
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **TypeScript** across both the frontend and backend.
- **Alternatives Considered:** JavaScript (ES Modules) across both layers; hybrid TypeScript/JavaScript setup.
- **Rationale & Trade-offs:** Provides compile-time type safety across database models, Express services, API contracts, and React components, making bugs easier to catch and refactoring safer long-term. Adds a small build/dev setup (`tsx`/`tsc` on backend, built into Vite on frontend) while remaining fully compliant with the TECH4YOUTH handbook.

### ADR-002: Frontend Build Tool & Styling
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **Vite + React (TypeScript) + Tailwind CSS** (with React Router for client-side navigation).
- **Alternatives Considered:** Vite + React + CSS Modules; Vite + React + Plain CSS.
- **Rationale & Trade-offs:** Vite offers fast dev startup and native TypeScript support; Tailwind CSS ensures consistent responsive design across mobile, tablet, and desktop without global style collisions or dead CSS. Requires minor familiarity with utility classes while staying fully compliant with the TECH4YOUTH handbook.

### ADR-003: Backend Framework
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **Express.js** (with TypeScript and standard security/HTTP middleware such as `cors` and `helmet`).
- **Alternatives Considered:** Fastify with TypeScript; NestJS with TypeScript.
- **Rationale & Trade-offs:** Express.js directly satisfies the TECH4YOUTH handbook requirement (20% grading weight for Node.js & Express) while keeping the request pipeline transparent and easy to organize into clean `routes → controllers → services → repositories` layers. Avoids unnecessary framework abstraction or rubric risk.

### ADR-004: MySQL Database Access Layer
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **Drizzle ORM** on top of **`mysql2`** (with `drizzle-kit` generating plain readable `.sql` migrations).
- **Alternatives Considered:** Direct `mysql2` (raw parameterised SQL); Prisma ORM; Sequelize.
- **Rationale & Trade-offs:** Drizzle provides end-to-end TypeScript inference, native MySQL transaction and `FOR UPDATE` row-locking support for double-booking prevention, and SQL-like query syntax that stays close to raw MySQL—keeping every query parameterised, transparent, and easy to translate to raw SQL during capstone evaluation.

### ADR-005: Validation & Centralized Error Handling
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **Zod** for request, environment variable (fail-fast startup), and frontend form validation, paired with a custom typed **`AppError`** class hierarchy and centralized Express error-handling middleware.
- **Alternatives Considered:** `express-validator`; Joi.
- **Rationale & Trade-offs:** Zod provides TypeScript-first schema validation with inferred static types (`z.infer`), eliminating schema-to-type drift across backend and frontend, while centralizing error mapping prevents leaked stack traces and keeps API error responses uniform.

### ADR-006: Linting, Formatting & Testing Stack
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **ESLint + Prettier** for linting/formatting and **Vitest + Supertest** for automated unit and API integration tests (complementing Postman endpoint verification).
- **Alternatives Considered:** ESLint + Prettier + Jest (`ts-jest`) + Supertest; Biome + Vitest + Supertest.
- **Rationale & Trade-offs:** Keeps linting/formatting aligned with ADR-000 while using Vitest for frictionless native TypeScript/ESM testing alongside Vite and Supertest for end-to-end Express route and concurrency/conflict testing.

### ADR-007: Repository Folder Layout
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **`frontend/` + `backend/` + `docs/`** with independent `package.json` files (npm).
- **Alternatives Considered:** `client/` + `server/` + `docs/`; npm/pnpm Workspaces monorepo (`apps/*` + `packages/shared`).
- **Rationale & Trade-offs:** Gives clean separation with zero workspace hoisting friction and maps directly to independent cloud deployments (e.g., Vercel/Netlify for `frontend/`, Render/Railway for `backend/`). `docs/` holds capstone deliverables (proposal, wireframes, ERD, Postman collection).

### ADR-008: User Roles & Permissions
- **Gate:** Gate 2
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Support **three roles**: `patient`, `doctor`, and `admin` (with a dedicated Admin dashboard).
  - **Patient:** Self-registers, searches/filters verified doctors & services, books/cancels own appointments, views booking history.
  - **Doctor:** Self-registers, manages own profile, consultation services, pricing, availability slots, and incoming appointment statuses.
  - **Admin:** Seeded account (never self-registered via public signup); verifies/suspends doctor profiles, monitors platform-wide appointments, and views platform metrics/aggregations.
- **Alternatives Considered:** Two roles (`patient`, `doctor`) only; two roles plus backend-only `admin`.
- **Rationale & Trade-offs:** Adds realistic healthcare governance (doctor verification + platform oversight) and naturally showcases SQL aggregation queries (`COUNT`, `SUM`, `AVG`) on the admin dashboard, at the trade-off of extra RBAC routes, verification state checks, and a third UI portal.

### ADR-009: Consultation Modes & Doctor Profile Fields
- **Gate:** Gate 2
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Support **both In-Person and Online consultations** (configured per service as `in_person`, `online`, or `both`, with patient choice when `both` and an optional `meeting_link` on online appointments) plus a full structured doctor profile (`specialty`, `qualifications`, `license_number`, `years_of_experience`, `bio`, `clinic_name`, `clinic_address`, `city`, `verification_status`).
- **Alternatives Considered:** In-person consultations only; online/telehealth consultations only.
- **Rationale & Trade-offs:** Models realistic medical consultations and gives patients rich filters (specialty, city, mode, fee) and admins meaningful verification info (`license_number`), without taking on complex built-in video streaming infrastructure.

### ADR-010: Availability Slot Model
- **Gate:** Gate 2
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Model doctor availability as **concrete rows in `availability_slots`** (`start_time`, `end_time`, `status`: `available` | `booked` | `blocked`) with server-side non-overlap and no-past-time validation, plus a **bulk slot generator endpoint** (e.g., generating fixed-duration slots across a date/time window) for doctor convenience.
- **Alternatives Considered:** Concrete single-slot creation only; recurring weekly schedule rules with dynamic runtime calculation.
- **Rationale & Trade-offs:** Keeps row-level MySQL transaction locking (`SELECT ... FOR UPDATE`) simple and bulletproof for conflict prevention while giving doctors fast schedule management during demos and daily use.

### ADR-011: Appointment Lifecycle, Cancellation & Conflict Rules
- **Gate:** Gate 2
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:**
  - **Lifecycle statuses:** `pending` → `confirmed` → `completed`, or `pending | confirmed` → `cancelled` (with optional `cancellation_reason` and `cancelled_by` tracking).
  - **Booking:** Patient books an `available` future slot for a `verified` doctor's active service; appointment is created as `pending` and the slot atomically flips to `booked` inside a MySQL transaction.
  - **Cancellation:** Patients may cancel up to **2 hours** before `start_time`; doctors and admins may cancel anytime before `completed`. Cancelling a future appointment atomically releases the slot back to `available`.
  - **Conflict guards:** Reject past slots, unverified doctors, unavailable/booked slots (via `SELECT ... FOR UPDATE`), self-booking, doctor overlapping slots, and **patient overlapping active appointments across any doctor** (`existing.start_time < new.end_time AND existing.end_time > new.start_time`, while still permitting back-to-back bookings).
- **Alternatives Considered:** Instant confirmation (3-state flow); 5-state flow with `no_show` and atomic rescheduling.
- **Rationale & Trade-offs:** Enforces clear clinic workflow and strict conflict safety without overcomplicating MVP transactions; easy to unit-test every valid and invalid state transition.

### ADR-012: MySQL Table Set & Normalization
- **Gate:** Gate 3
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Model **7 normalized MySQL tables**: `users`, `provider_profiles`, `specialties`, `provider_specialties` (M:N join table), `services`, `availability_slots`, and `appointments`.
- **Alternatives Considered:** 6 tables (`specialties` 1:N lookup); 5 core tables only with free-text `specialty`.
- **Rationale & Trade-offs:** Covers all 5 handbook-mandated core entities while explicitly showcasing `1:1` (`users` ↔ `provider_profiles`), `1:N` (`provider_profiles` → `services` & `availability_slots`), and `M:N` (`provider_profiles` ↔ `specialties`, plus patients ↔ doctors via `appointments`). Eliminates specialty spelling drift in search filters and gives admins a clean specialty catalog.

### ADR-013: MySQL Schema Columns, Keys, Constraints & Double-Booking Safeguards
- **Gate:** Gate 3
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:**
  - Use `INT UNSIGNED AUTO_INCREMENT` primary keys across all 7 tables, with **non-1, non-round `AUTO_INCREMENT` starting offsets** configured in migrations for sensitive tables (`users`, `provider_profiles`, `appointments`, `services`, `availability_slots`) so sequential IDs do not casually reveal database record counts (paired with strict ownership authorization on all private endpoints).
  - Store all appointment/slot timestamps in **UTC `DATETIME`**, consultation fees as **`DECIMAL(10, 2)`** with default currency **`NGN`**, and snapshot `start_time`, `end_time`, `fee_amount`, and `currency` onto `appointments` at booking time.
  - Enforce **belt-and-suspenders double-booking prevention**:
    1. MySQL transaction locking target slot via `SELECT ... FOR UPDATE`, verifying doctor verification, future time, slot availability, and zero patient time overlap before atomically inserting `appointments` and setting `availability_slots.status = 'booked'`.
    2. Database-level `UNIQUE` index on stored generated column `active_slot_id` (`IF(status IN ('pending','confirmed'), availability_slot_id, NULL)`), guaranteeing at most one active booking per slot while allowing re-booking after cancellations.
  - Add composite indexes for doctor search (`verification_status, city`), service filtering (`provider_profile_id, is_active`, `fee_amount`), slot availability (`provider_profile_id, status, start_time`), and appointment history/overlap queries (`patient_id, status, start_time`, `provider_profile_id, status, start_time`).
- **Alternatives Considered:** Starting `AUTO_INCREMENT` at `1`; `USD` default currency; `CHAR(36)` UUID primary keys.
- **Rationale & Trade-offs:** Preserves fast InnoDB clustered indexing and clean JS/TS numeric IDs while preventing casual record-count disclosure and ensuring concurrency-safe, database-enforced booking integrity.

### ADR-014: REST API Structure, Endpoint Map & Success Envelope
- **Gate:** Gate 4
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:**
  - Version all API routes under **`/api/v1`** with `kebab-case` paths and `camelCase` JSON payloads.
  - Organize endpoints cleanly by domain: `/health`, `/auth/*`, `/specialties/*`, `/doctors` & `/doctors/:id` (public discovery), `/doctors/me/*` (profile, dashboard metrics, services, slots, bulk slots with JWT-derived ownership), `/services` (public search), `/appointments/*`, and `/admin/*` (overview, doctor verification, user status).
  - Return consistent success envelopes: `{ data: <object|array> }` for single/non-paginated responses and `{ data: [...], meta: { page, limit, total, totalPages } }` for paginated endpoints.
- **Alternatives Considered:** `{ success, data, meta? }` envelope; unversioned `/api` flat routes with raw JSON.
- **Rationale & Trade-offs:** Enforces clear ownership boundaries via `/doctors/me/*`, keeps React API client types uniform across all endpoints, and maps cleanly to Postman collections and Express routers.

### ADR-015: Standard Error Envelope & HTTP Status Mapping
- **Gate:** Gate 4
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Standardize all API errors on `{ error: { code, message, details? } }` via a centralized Express error middleware and typed `AppError` hierarchy mapped to semantic HTTP status codes (`400` validation with field details, `401` auth failure, `403` RBAC/ownership/inactive denial, `404` not found, `409` uniqueness/overlap/double-booking conflicts, `422` business rule violations, `500` sanitized unexpected error).
- **Alternatives Considered:** RFC 9457 Problem Details; minimal flat `{ message, errors? }`.
- **Rationale & Trade-offs:** Machine-readable `code` strings allow reliable frontend conflict handling and automated assertions without leaking internal stack traces or SQL details.

### ADR-016: JWT Authentication, Storage & Role Authorization Middleware
- **Gate:** Gate 4
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:**
  - Hash passwords with **`bcrypt`** (cost factor 12).
  - Issue **Bearer JWTs** (`Authorization: Bearer <token>`, configurable expiry defaulting to `24h`) stored in frontend `localStorage` via the centralized API client.
  - Enforce `authenticate` middleware (verifies JWT signature/expiry and confirms `users.is_active === true` so Admin deactivation takes immediate effect) and `requireRole(...roles)` middleware for RBAC.
  - Apply `helmet`, strict CORS origin configuration, and basic rate limiting on `/api/v1/auth/*`.
- **Alternatives Considered:** `httpOnly` cookie JWT; short-lived access JWT + DB-backed refresh token rotation.
- **Rationale & Trade-offs:** Avoids cross-origin third-party cookie issues when deploying frontend and backend on separate hosts and works seamlessly with Postman, while mitigating XSS via React auto-escaping, `helmet`, and Zod validation.

### ADR-017: Frontend Sitemap, Routing & Protected Route Guards
- **Gate:** Gate 5
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use React Router with role-prefixed nested layouts and `<ProtectedRoute allowedRoles={...}>` guards:
  - **Public:** `/`, `/doctors`, `/doctors/:id`, `/services`, `/login`, `/register`.
  - **Patient:** `/patient/appointments`, `/patient/profile`.
  - **Doctor:** `/doctor/dashboard`, `/doctor/profile`, `/doctor/services`, `/doctor/slots`, `/doctor/appointments`.
  - **Admin:** `/admin/dashboard`, `/admin/doctors`, `/admin/specialties`, `/admin/users`, `/admin/appointments`.
- **Alternatives Considered:** Role-prefixed routes without `/services`; single unified `/dashboard` with role-switched tabs.
- **Rationale & Trade-offs:** Separates each role's workspace cleanly, provides deep-linkable URLs, enforces unambiguous route-level RBAC, and showcases both doctor and consultation-service search directly.

### ADR-018: Frontend Component Architecture, API Client & State Management
- **Gate:** Gate 5
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **feature-organised folders** (`src/api`, `src/context`, `src/components/ui`, `src/layouts`, `src/features/*`) powered by:
  - **Axios** centralized HTTP client (`VITE_API_BASE_URL`, request interceptor attaching Bearer JWT, response interceptor normalizing API errors into typed `ApiClientError`).
  - **TanStack Query (`@tanstack/react-query`)** for server-state fetching, caching, loading/error states, and automatic cache invalidation on mutations (e.g., refreshing doctor slots and appointment lists after booking or cancellation).
  - **React Context (`AuthContext`)** for global authentication session state (`user`, `token`, `login`, `register`, `logout`, `/auth/me` hydration).
  - **Zod** for client-side form validation aligned with backend schemas.
- **Alternatives Considered:** Native `fetch` + plain React hooks; Axios + Redux Toolkit.
- **Rationale & Trade-offs:** Eliminates manual `useEffect` fetch boilerplate and keeps real-time slot availability and appointment lists synchronized via query invalidation, at the modest trade-off of learning TanStack Query's query-key and mutation conventions.

### ADR-019: Frontend Visual Design System, Theme & UI States
- **Gate:** Gate 5
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Adopt the developer-provided **Tailwind CSS v4 (`@import "tailwindcss"` + `@theme inline`) OKLCH design system** featuring Mint/Emerald primary tokens (`oklch(0.8348 0.1302 160.9080)` light / `oklch(0.4365 0.1044 156.7556)` dark), neutral surfaces, `Outfit` typography, Lucide icons, Light/Dark theme toggle persisted in `localStorage` (UI preference only), fine-tuned muted-text hierarchy (`oklch(0.46 0 0)` light) and semantic status tokens, mobile-first responsive layouts with collapsible portal sidebar, and explicit loading skeletons, empty states, and retryable error states on every data view.
- **Alternatives Considered:** Light-only Teal Clinical Trust; Light-only Indigo SaaS Health.
- **Rationale & Trade-offs:** Reflects the developer's exact brand aesthetic with crisp modern OKLCH tokens and light/dark parity while maintaining WCAG AA legibility and responsive polish.

### ADR-020: Hosting & Deployment Platforms (Revised for Railway All-in-One)
- **Gate:** Gate 6
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Deploy **all three services on Railway** in a single Railway project:
  - **MySQL 8:** Railway managed MySQL service connected via private networking (`MYSQL_URL` / `MYSQLHOST` / `DB_*`).
  - **Backend (`backend/`):** Railway Node service configured via `backend/railway.json` (`preDeployCommand` running compiled migrations + idempotent seed, `healthcheckPath: /api/v1/health`, `trust proxy` enabled for rate limiting behind Railway's edge proxy).
  - **Frontend (`frontend/`):** Railway Node service configured via `frontend/railway.json`, building the Vite bundle with `VITE_API_BASE_URL` and serving `dist/` via `serve -s dist` for clean React Router SPA fallback routing.
- **Alternatives Considered:** Vercel (`frontend/`) + Render (`backend/`) + Aiven MySQL (initial Gate 6 draft); Netlify + Render + Managed MySQL.
- **Rationale & Trade-offs:** Unifies logs, environment variable references (`${{MySQL.MYSQL_URL}}`), and private DB networking inside one Railway dashboard, simplifying capstone deployment and live troubleshooting.

### ADR-021: Verification Suite & Capstone Deliverables Bundle
- **Gate:** Gate 6
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Deliver the full TECH4YOUTH capstone documentation and verification bundle:
  - **Automated tests:** Backend Vitest + Supertest (`16` tests covering Auth/RBAC, Zod validation, double-booking, patient time overlap, 2-hour cancellation cutoff, status state machine, and bulk slot generation) + Frontend Vitest (`3` helper tests).
  - **Postman collection:** Importable Postman v2.1 suite (`docs/dokinta.postman_collection.json`) with automated test assertions including `409 SLOT_ALREADY_BOOKED` verification.
  - **Deployment manifests:** `frontend/vercel.json` (SPA fallback rewrites) and root `render.yaml` (Express backend web service).
  - **Documentation:** Root `README.md`, `docs/project-proposal.md`, `docs/wireframes-and-ux.md`, `docs/database-erd.md`, `docs/api-contract.md`, and `docs/presentation-checklist.md`.
- **Alternatives Considered:** Core technical deliverables only; deliverables plus local `git init`.
- **Rationale & Trade-offs:** Satisfies every TECH4YOUTH capstone deliverable and assessment rubric category cleanly without leaving any documentation gaps.

---

## Pending Decisions (To Be Completed via Decision Gates)

### Gate 1 — Stack & Tooling Foundation (`Approved`)
- [x] Language: TypeScript vs. JavaScript (frontend & backend) — *Approved: TypeScript (ADR-001)*
- [x] Frontend build tool & styling: Vite + Tailwind CSS vs. CSS Modules / plain CSS — *Approved: Vite + React + Tailwind CSS (ADR-002)*
- [x] Backend framework: Express.js (handbook default) vs. alternative — *Approved: Express.js with TypeScript (ADR-003)*
- [x] Database access layer: Drizzle ORM vs. Prisma vs. Sequelize vs. direct `mysql2` — *Approved: Drizzle ORM on top of `mysql2` (ADR-004)*
- [x] Validation library (e.g., Zod) & error handling utilities — *Approved: Zod + custom typed `AppError` middleware (ADR-005)*
- [x] Linting, formatting & testing stack (ESLint, Prettier, Vitest/Jest + Supertest) — *Approved: ESLint + Prettier + Vitest + Supertest (ADR-006)*
- [x] Repository folder layout (e.g., `frontend/` + `backend/` vs. `client/` + `server/`) — *Approved: `frontend/` + `backend/` + `docs/` (ADR-007)*

### Gate 2 — Domain Scope & Business Rules (`Approved`)
- [x] Final user roles & permissions (Patient, Doctor, optional Admin) — *Approved: Three roles (`patient`, `doctor`, `admin`) with admin dashboard (ADR-008)*
- [x] Consultation modes (in-person, video/online, or both) & doctor profile fields — *Approved: Both In-Person & Online per service + full doctor profile (ADR-009)*
- [x] Availability slot model (fixed slots vs. recurring schedule windows) — *Approved: Concrete `availability_slots` + bulk slot generator helper (ADR-010)*
- [x] Appointment lifecycle statuses, cancellation window, and conflict-prevention rules — *Approved: 4-state lifecycle (`pending` → `confirmed` → `completed` / `cancelled`), 2h patient cutoff, atomic slot release, strict conflict guards (ADR-011)*

### Gate 3 — MySQL Database Schema & Models (`Approved`)
- [x] Approve tables (`users`, `provider_profiles`, `services`, `availability_slots`, `appointments`) — *Approved: 7 normalized tables adding `specialties` & `provider_specialties` (ADR-012)*
- [x] Approve columns, constraints, indexes, foreign keys, and double-booking transaction boundaries — *Approved: `INT UNSIGNED` PKs with non-1 `AUTO_INCREMENT` offsets on sensitive tables, `NGN` default currency, generated `active_slot_id` unique guard, `SELECT ... FOR UPDATE` transactions (ADR-013)*

### Gate 4 — REST API Contract & Security (`Approved`)
- [x] Approve API prefix, endpoint map, and request/response JSON shapes — *Approved: `/api/v1` REST routes, `/doctors/me/*` ownership routes, `camelCase` JSON, `{ data, meta? }` envelope (ADR-014)*
- [x] Approve standard error response envelope and status codes — *Approved: `{ error: { code, message, details? } }` + semantic HTTP status codes (ADR-015)*
- [x] Approve JWT storage/expiry strategy and role-authorization middleware — *Approved: Bearer JWT (`Authorization` header, 24h expiry, `localStorage`, `bcrypt` cost 12, `authenticate` + `requireRole`, active-account check, auth rate-limiting) (ADR-016)*

### Gate 5 — Frontend Architecture & UX (`Approved`)
- [x] Approve sitemap/routes and protected route guards — *Approved: Role-prefixed routes (`/patient/*`, `/doctor/*`, `/admin/*`) + public `/`, `/doctors`, `/doctors/:id`, `/services` with `<ProtectedRoute>` guards (ADR-017)*
- [x] Approve component architecture, API client, and state management approach — *Approved: Feature-organised folders + Axios client + TanStack Query + `AuthContext` + Zod form validation (ADR-018)*
- [x] Approve design system/theme, responsive breakpoints, and loading/empty/error patterns — *Approved: Custom Tailwind CSS v4 OKLCH Mint/Emerald + Neutral Light & Dark theme with `Outfit` font, theme toggle, Lucide icons, and explicit loading/empty/error states (ADR-019)*

### Gate 6 — Verification, Documentation & Deployment (`Approved`)
- [x] Approve critical automated test cases & Postman test collection — *Approved: 19 automated Vitest/Supertest tests + Postman v2.1 collection with conflict assertions (ADR-021)*
- [x] Approve hosting platforms for frontend, backend, and MySQL database — *Approved: Railway All-in-One (`frontend/` + `backend/` + Railway MySQL) (ADR-020, revised)*
- [x] Finalize README, API docs, screenshots, and presentation checklist — *Approved: Full Capstone Deliverables Bundle (`README.md`, `vercel.json`, `render.yaml`, Postman collection, proposal, wireframes, presentation guide) (ADR-021)*

---

## Decision Record Template

Copy this template whenever a new decision is approved:

```markdown
### ADR-XXX: <Short Decision Title>
- **Gate:** Gate N
- **Date:** YYYY-MM-DD
- **Status:** `Approved`
- **Decision:** <What we chose>
- **Alternatives Considered:** <Other options weighed>
- **Rationale & Trade-offs:** <Why this choice fits maintainability, scope, and handbook compliance>
```
