---
description: TECH4YOUTH Full-Stack Capstone governance shell, decision-gate workflow, engineering standards, and Project 3 (Dokinta - Doctor Consultation Booking) requirements. Always enforce unless the user explicitly overrides a requirement.
---

# Dokinta — Project Rules, Decision Gates & Engineering Standards

> **Enforcement Policy:** Always follow and enforce every rule in this file when planning, generating code, reviewing, refactoring, or debugging **Dokinta**, unless the developer explicitly instructs you to override a specific requirement. Never silently make major technical, architectural, or schema decisions on your own—always run the relevant Decision Gate first and record outcomes in [`DECISIONS.md`](./DECISIONS.md).

**Source:** TECH4YOUTH Full-Stack Web Development Capstone Project Handbook — **Project 3: Appointment Booking Platform** (tailored for **Doctor Consultations**).

---

## 1. Active Developer Involvement & Decision-Gate Workflow

This project is built **collaboratively** so the developer understands every choice and can maintain the codebase independently long-term.

### Mandatory Decision-Gate Rules
1. **Check [`DECISIONS.md`](./DECISIONS.md) before starting work:** Never implement a layer or feature whose governing Decision Gate is still `Pending`.
2. **Interview one decision at a time:** When resolving a gate, ask the developer about decisions one-by-one (like `/grill-me`). For each decision, present:
   - Your **recommended option** first (marked `(Recommended)`),
   - 2–3 clear alternatives,
   - Practical trade-offs (maintainability, learning curve, and **TECH4YOUTH handbook compliance**).
3. **Wait for explicit approval before writing code:** Do not install packages, scaffold frameworks, create database tables, or invent API shapes until the developer approves the gate.
4. **Log every finalized choice:** Immediately record approved decisions (decision, rationale, alternatives considered, date) in [`DECISIONS.md`](./DECISIONS.md).
5. **Stick to recorded decisions (No silent drift):** Once a convention, library, or pattern is logged in `DECISIONS.md`, follow it consistently across the entire codebase. Never introduce a competing pattern without proposing an update to `DECISIONS.md` first.
6. **Flag handbook conflicts transparently:** If any proposed choice risks conflicting with the TECH4YOUTH handbook or grading rubric (e.g., replacing Express with an unrelated framework, moving off MySQL, or using `LocalStorage` for core records), explicitly flag the risk before proceeding.

### Default Build Order (Contract-First / Bottom-Up)
Work through the project in this sequence unless the developer requests otherwise:
1. **Gate 1 — Stack & Tooling Foundation:** Language (TypeScript vs. JavaScript), frontend build tool & styling (e.g., Vite + Tailwind CSS vs. plain CSS), backend framework, DB access layer (Drizzle ORM / Prisma / `mysql2`), validation library, linting/formatting, testing tools, and repository layout.
2. **Gate 2 — Domain Scope & Business Rules:** Roles, permissions, MVP vs. stretch features, consultation modes, availability slot rules, and cancellation/conflict policies.
3. **Gate 3 — Database Schema & Models (MySQL):** Approve every table, column, key, constraint, index, and transaction boundary before writing schema/migration code.
4. **Gate 4 — REST API Contract & Security:** Approve endpoints, request/response envelopes, error format, auth/JWT flow, and pagination/filtering conventions before writing backend code. Build and verify the API against MySQL.
5. **Gate 5 — Frontend Architecture & UX:** Approve pages/routes, component structure, state/API client layer, form validation, and responsive UI patterns. Build the React frontend directly against the live backend API.
6. **Gate 6 — Verification, Docs & Deployment:** Approve critical test coverage, Postman tests, README/API docs, and deployment setup.

---

## 2. Project Identity & Core Features (Project 3 — Doctor Consultations)

- **Application Name:** Dokinta
- **Capstone Track:** Project 3 — Appointment Booking Platform (Doctor Consultation Booking)
- **Purpose:** A full-stack web platform connecting patients with doctors so patients can discover doctors and consultation services, check real-time availability slots, and book or manage consultations without scheduling conflicts.
- **Primary User Roles:**
  - **Patient (Customer):** Registers/logs in, searches and filters doctors and consultation services, views doctor profiles and fees, books available consultation slots, views booking history, and cancels appointments.
  - **Doctor (Service Provider):** Registers/logs in, manages doctor profile (specialty, bio, credentials), defines consultation services and fees, manages availability slots, and reviews/updates appointment statuses.

### Required Core Features (End-to-End)
1. **Patient & Doctor Registration/Auth:** Registration, login, and role-based access control separating patient and doctor capabilities.
2. **Doctor Profiles, Services & Pricing:** Doctors manage their own profiles (specialty, qualifications, clinic/consultation details), consultation services offered, and consultation fees (strict ownership authorization).
3. **Doctor Availability Management:** Doctors create, update, and remove their open availability slots without creating overlapping slots.
4. **Appointment Requests & Booking Status:** Patients book available consultation slots; appointments track clear lifecycle statuses (e.g., `pending`, `confirmed`, `completed`, `cancelled`) with doctor status management.
5. **Booking History & Cancellation:** Patients and doctors view past and upcoming consultations, and authorised users cancel appointments (releasing the slot cleanly where appropriate).
6. **Conflict-Prevention Validation (Critical):** Enforce strict server-side and database-level validation inside a DB transaction so two patients cannot double-book the same doctor/slot and appointments cannot be scheduled in the past or on overlapping times.
7. **Search & Filtering:** Patients search and filter doctors and consultation services (e.g., specialty, doctor name, service, price, availability).

---

## 3. Technology Stack Policy (Handbook Core + Opt-In Modern Tooling)

Keep the handbook's required pillars as the safe default core, while actively offering modern additions during Gate 1:

| Layer | Handbook Core Default | Approved Opt-In Additions (Confirm in Gate 1) | Enforcement Rule |
| :--- | :--- | :--- | :--- |
| **Frontend** | HTML5, CSS3, JavaScript, React.js, React Router | TypeScript, Vite, Tailwind CSS (or CSS Modules) | Semantic HTML, responsive layouts, reusable components, React Router navigation. |
| **HTTP Client** | `fetch` or `axios` | Typed API client wrapper | Centralize API calls; configure base URLs via environment variables. |
| **Backend** | Node.js, Express.js | TypeScript, Express-compatible middleware/tooling (flag handbook trade-offs before switching off Express to another framework like AdonisJS/NestJS) | Clean layered REST API with proper HTTP verbs and status codes. |
| **Database** | MySQL | — (**MySQL is required**) | Persist all core records in MySQL. Never substitute `LocalStorage` for core data. |
| **DB Access** | `mysql2` | **Drizzle ORM**, Prisma, or Sequelize (MySQL-compatible) | Use parameterised queries only (via ORM query builder or `mysql2` `?` placeholders). Keep queries understandable so the developer can also write/modify equivalent SQL live during evaluation. |
| **Auth & Validation** | `bcrypt`, JWT (`jsonwebtoken`), `.env` | Schema validators (e.g., Zod) | Hash passwords with `bcrypt`, protect restricted routes with JWT + role checks, validate inputs on both frontend and backend. |
| **Quality & Delivery** | Postman, Git/GitHub, Online Deployment | ESLint, Prettier, Vitest/Jest + Supertest | Keep code linted, tested, documented, and deployment-ready. |

---

## 4. Database & Data Integrity Rules (MySQL)

### Core Entities to Model (Confirm Details in Gate 3)
Design normalised relational tables with primary keys, foreign keys, constraints, and appropriate 1:1, 1:N, and M:N relationships covering at minimum:
- `users`
- `provider_profiles` (doctor profiles)
- `services` (consultation services & pricing)
- `availability_slots`
- `appointments`

### Non-Negotiable Database Rules
- **No `LocalStorage` for core records:** `LocalStorage` may only store temporary UI preferences (or auth token if chosen in Gate 4). Users, doctor profiles, services, availability slots, and appointments MUST live in MySQL.
- **Parameterised queries only:** Never interpolate raw user input into SQL strings.
- **Relational queries:** Properly leverage joins (`INNER JOIN` / `LEFT JOIN`), filtering (`WHERE`, `AND`, `OR`, `LIKE`), sorting/pagination (`ORDER BY`, `LIMIT`), and aggregations (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`) for summaries such as upcoming consultation counts and doctor booking metrics.
- **Concurrency-safe slot locking:** Use database transactions and appropriate uniqueness/conflict checks when booking or cancelling slots so concurrent requests cannot double-book a doctor.

---

## 5. Maintainability, Architecture & Bug-Spotting Standards

Write code as if the developer will maintain and debug it alone a year from now.

### Architecture & Separation of Concerns
- **Layered Backend:** Strictly separate responsibilities:
  - `routes/` — HTTP route definitions and middleware attachment only (no business logic or DB queries).
  - `controllers/` — Extract validated request inputs, invoke service methods, return consistent HTTP responses.
  - `services/` — Core business logic, ownership/role rules, conflict checks, and transaction coordination.
  - `repositories/` (or `db/`) — Isolated MySQL / ORM data access layer.
  - `middleware/` — Authentication, role authorization, request validation, and centralized error handling.
  - `validators/` — Reusable request/input validation schemas.
- **Feature-Organised Frontend:** Group related pages, components, and hooks cleanly by feature; keep shared primitives in a dedicated UI folder; route all network traffic through a centralized API client layer.
- **Small, Single-Responsibility Units:** Keep functions and components focused on one clear responsibility. Extract reusable helpers rather than duplicating logic.

### Consistent Coding Guidelines & Tooling
- **Naming conventions:** Follow one consistent convention everywhere—`camelCase` for JS/TS variables and functions, `PascalCase` for React components/classes/types, `snake_case` for MySQL tables and columns, `kebab-case` for REST URL paths, and `UPPER_SNAKE_CASE` for constants and env vars.
- **Automated formatting & linting:** Set up ESLint + Prettier during Gate 1 and keep zero lint/type errors. Do not silence warnings with broad disable comments unless justified in a comment.
- **Fail-fast startup config:** Validate required environment variables at startup so misconfiguration fails immediately with a clear error message.

### Error Handling, Observability & Testing
- **Centralized error handling:** Use named/typed domain error classes mapped to clear HTTP status codes and a single consistent JSON error format (e.g., `{ error: { code, message, details? } }`). Never swallow errors silently or leak stack traces/secrets to clients.
- **Clear error logging:** Log unexpected backend errors with enough structured context (route, error code, message) to spot and trace bugs quickly—without logging passwords, tokens, or sensitive patient info.
- **Frontend UI states:** Every data-driven view MUST handle **loading**, **success**, **empty/no-results**, and **error** states explicitly, and work cleanly across mobile, tablet, and desktop screen sizes with accessible form labels.
- **Targeted automated tests:** Write automated tests covering high-risk flows—especially authentication/authorization, validation edge cases, and appointment conflict/double-booking prevention—in addition to Postman API verification.

---

## 6. Code Commenting Standard (Structured Intent & Flow)

Write clear, educational comments that make the codebase easy to read and debug without adding clutter:
- **File header:** Add a brief 1–3 line header comment at the top of each non-trivial module explaining its responsibility and role in the request/UI flow.
- **Public interfaces (JSDoc):** Document exported functions, services, controllers, middleware, hooks, and React components with concise JSDoc (purpose, parameters, return value, and key error cases).
- **Explain "why", not "what":** Add inline comments for non-obvious business logic, slot-conflict/transaction guards, validation rules, complex SQL/ORM queries, and state transitions.
- **No noisy comments:** Do NOT comment self-explanatory lines (e.g., `// return appointment`).

---

## 7. Security, Deliverables & Capstone Assessment Alignment

- **Never commit secrets:** Keep DB credentials, JWT secrets, and API keys out of source control. Maintain `.gitignore` (ignoring `.env`) and keep `.env.example` updated.
- **Explainable code:** The developer must be able to trace any request end-to-end (`React → API client → Express route/controller/service → ORM/mysql2 → MySQL`) and write or modify SQL queries live during evaluation.
- **Document third-party assets/libraries:** Acknowledge external libraries, templates, APIs, or media assets in `README.md`.

### Required Capstone Deliverables
1. Project proposal (name, purpose, problem statement, objectives, target users) & feature scope
2. Wireframes or interface design samples
3. Relational database design (tables, key fields, relationships, SQL/schema definitions)
4. Organised GitHub repository (frontend & backend source code + `DECISIONS.md`)
5. Complete `README.md` (setup, tech stack, features, `.env` guide, screenshots, live URLs)
6. API endpoint documentation & Postman verification
7. Deployed live frontend and live backend/API working end-to-end

### Grading Weights (100 Marks)
Node.js & Express backend (**20%**) · UI/UX & responsiveness (**15%**) · React frontend (**15%**) · MySQL design & integration (**15%**) · Auth & security (**10%**) · Functional features & CRUD (**10%**) · Testing & error handling (**5%**) · Deployment & docs (**5%**) · Presentation & code explanation (**5%**).
