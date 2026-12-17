# Dokinta - Doctor Consultation Booking Platform

**TECH4YOUTH Full-Stack Web Development Capstone Project Report**  
**Track:** Project 3 - Appointment Booking Platform  
**GitHub Repository:** https://github.com/Nathandcwendy/dokinta  
**Date:** December 2026

---

## 1. Overview

Dokinta is a full-stack web application for discovering doctors and booking medical consultations. Built with React, TypeScript, Express.js, Drizzle ORM, and MySQL 8, it supports three user roles: patients, doctors, and admins.

Patients can browse verified doctors, filter by specialty, city, consultation mode (in-person or online), or price, and book open time slots. Doctors manage their profiles, consultation services, pricing, availability slots, and booking statuses. Admins review and verify doctor accounts, maintain the list of medical specialties, and monitor users and appointments.

---

## 2. Problem Statement

Booking a doctor's appointment is still often handled through phone calls, text messages, or walking into a clinic. Patients rarely have an easy way to see which doctors are available, how much a consultation costs, or whether a doctor's details are verified. For doctors, handling bookings manually makes it easy to double-book time slots or lose track of requests. Dokinta brings doctor search, schedule management, and appointment booking into one web app.

---

## 3. Project Objectives

- Build a searchable directory of verified doctors and consultation services with filters for specialty, city, price, availability, and consultation type (in-person or online).
- Let doctors manage their profiles, services, fees, and open time slots, including a bulk slot generator for creating multiple slots at once.
- Add authentication and role-based access control separating patient, doctor, and admin features.
- Prevent double-booking, past-time bookings, and overlapping patient appointments using server-side checks and MySQL transactions.
- Track appointment statuses (`pending`, `confirmed`, `completed`, `cancelled`), allow patients to cancel up to 2 hours before start time, and free up cancelled future slots automatically.
- Provide summary dashboards for doctors and admins using MySQL aggregate queries (`COUNT`, `SUM`, `AVG`).

---

## 4. Tech Stack & Architecture

The repository is split into `frontend/`, `backend/`, and `docs/`.

| Area | Tools Used |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, TanStack Query, Axios, Zod, Lucide React |
| **Backend** | Node.js, Express.js, TypeScript, Drizzle ORM (`mysql2`), Zod, `bcrypt`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit` |
| **Database** | MySQL 8 (InnoDB, 7 normalized tables, foreign keys, check/unique constraints, SQL migrations via `drizzle-kit`) |
| **Testing & Lint** | Vitest, Supertest, Postman (v2.1 collection), ESLint, Prettier |
| **Hosting** | Railway (Frontend, Backend API, and Managed MySQL 8), Git & GitHub |

### Request Flow

```text
React Frontend (Axios + TanStack Query)
  -> Express Routes (/api/v1/*)
    -> Middleware (auth, role checks, Zod input validation, rate limiting)
      -> Controllers (handle HTTP request and response)
        -> Services (business rules, ownership checks, MySQL transactions)
          -> Repositories (parameterised Drizzle / mysql2 queries)
            -> MySQL 8 Database
```

---

## 5. Database Design (MySQL 8)

All application data is stored in MySQL across 7 normalized tables covering 1:1, 1:N, and M:N relationships:

| Table | Purpose | Key Details |
| :--- | :--- | :--- |
| `users` | Stores patient, doctor, and admin accounts | Unique email, `bcrypt` password hash, `is_active` flag |
| `provider_profiles` | Doctor profile and clinic information | 1:1 link to `users`, unique license number, `verification_status` (`pending`, `verified`, `suspended`) |
| `specialties` | List of medical specialties | Unique name and slug, managed by admins |
| `provider_specialties` | Join table linking doctors to specialties (M:N) | Composite primary key `(provider_profile_id, specialty_id)` |
| `services` | Consultation services offered by doctors | Price in `NGN` (`DECIMAL(10,2)`), duration in minutes, mode (`in_person`, `online`, `both`) |
| `availability_slots` | Specific UTC time slots created by doctors | Status (`available`, `booked`, `blocked`), `end_time > start_time` check |
| `appointments` | Booked consultations | Stores a snapshot of time and fee at booking, status, optional meeting link, cancellation notes |

### Preventing Double-Booking
1. **MySQL Transaction & Row Lock:** When a patient books a slot, the backend opens a transaction and locks the target slot row with `SELECT ... FOR UPDATE`. It verifies the slot is still `available` and in the future, the doctor is verified and active, and the patient has no overlapping active booking with another doctor before inserting the appointment and marking the slot `booked`.
2. **Unique Database Index:** The `appointments` table includes a stored generated column `active_slot_id` (set to `availability_slot_id` when status is `pending` or `confirmed`, and `NULL` otherwise) with a `UNIQUE` key. This makes it impossible for two active bookings to share a slot while still letting a slot be booked again after a cancellation.

---

## 6. REST API & Security

All endpoints are served under `/api/v1` and return consistent JSON responses (`{ data, meta? }` for success and `{ error: { code, message, details? } }` for errors).

- **Health & Auth:** `GET /health`, `POST /auth/register` (only allows `patient` or `doctor`), `POST /auth/login`, `GET/PATCH /auth/me`.
- **Public Discovery:** `GET /specialties`, `GET /doctors`, `GET /doctors/:id`, `GET /doctors/:id/slots`, `GET /services`.
- **Doctor Routes (`/doctors/me/*`):** Profile and specialties (`GET/PUT`), dashboard metrics (`GET`), services CRUD, and availability slot CRUD plus `POST /doctors/me/slots/bulk`.
- **Appointments (`/appointments/*`):** Book slot (`POST`), list appointments (`GET`), view details (`GET /:id`), update status (`PATCH /:id/status`), and cancel (`PATCH /:id/cancel`).
- **Admin Routes (`/admin/*`):** Platform summary (`GET /overview`), doctor verification (`GET /doctors`, `PATCH /doctors/:id/verification`), specialties CRUD, and user management (`GET /users`, `PATCH /users/:id/status`).

Security measures include `bcrypt` password hashing, Bearer JWT tokens with active-account checks on each request, role middleware (`patient`, `doctor`, `admin`), Zod input validation, Helmet headers, CORS restrictions, and rate limiting on auth routes.

---

## 7. Frontend Features

The frontend is a React + TypeScript app using Tailwind CSS (with a light/dark mode toggle) and React Router with protected routes per role:

- **Public Pages:** Home (`/`), Doctor Directory (`/doctors`), Doctor Details & Booking (`/doctors/:id`), Services (`/services`), Login (`/login`), and Register (`/register`).
- **Patient Portal:** Appointments list with upcoming/past tabs, meeting links for online visits, 2-hour cancellation check, and profile settings.
- **Doctor Portal:** Dashboard KPIs, profile/specialties editor, services management, single and bulk slot creation, and appointment status management.
- **Admin Portal:** Platform overview metrics, doctor verification queue, specialty catalog management, user activation/deactivation, and appointment list.

Every data page handles loading, empty, and error states cleanly and works on both mobile and desktop screens.

### Screenshots

#### Patient Appointments (`/patient/appointments`)
![Dokinta Patient Appointments](./screenshots/patient-appointments.png)

#### Admin User Directory (`/admin/users`)
![Dokinta Admin User Directory](./screenshots/admin-users.png)

---

## 8. Testing & Deployment

- **Automated Tests:** 25 Vitest tests in total (19 backend tests with Supertest covering auth, role access, validation, double-booking, patient overlap, 2-hour cancellation cutoff, status updates, and bulk slots; plus 6 frontend unit tests for formatting and API URL helpers).
- **Postman Collection:** `docs/dokinta.postman_collection.json` can be imported into Postman to test the main flows end to end, including verifying that booking the same slot twice returns `409`.
- **Deployment:** Configured for Railway using `backend/railway.json` (builds TypeScript, runs migrations and seed on deploy, checks `/api/v1/health`) and `frontend/railway.json` (builds Vite output and serves the SPA via `frontend/server.mjs`), connected to Railway Managed MySQL.

---

## 9. Included Project Files

- `DECISIONS.md` - Architecture and design decisions log
- `docs/project-proposal.md` - Initial project proposal
- `docs/database-erd.md` - Database ERD and table notes
- `backend/drizzle/0000_initial_schema.sql` - MySQL schema migration
- `docs/api-contract.md` - REST API endpoint documentation
- `docs/wireframes-and-ux.md` - Page layouts and user flow wireframes
- `docs/dokinta.postman_collection.json` - Postman test collection
- `docs/presentation-checklist.md` - Demo flow and raw SQL query reference
