# Dokinta — Capstone Project Proposal (Project 3: Appointment Booking Platform)

## 1. Project Identity
- **Application Name:** Dokinta
- **Track:** TECH4YOUTH Full-Stack Web Development Capstone — Project 3 (Appointment Booking Platform)
- **Domain Focus:** Doctor Consultation Discovery & Conflict-Free Appointment Booking

## 2. Problem Statement
Patients seeking timely medical consultations often struggle with fragmented clinic directories, opaque consultation fees, unverified practitioner listings, and manual phone/WhatsApp scheduling that leads to double-bookings, missed follow-ups, and wasted travel. Meanwhile, doctors lack a lightweight, self-managed schedule tool to publish open consultation slots, handle in-person and online visits, and keep appointment requests organized.

## 3. Purpose & Objectives
Dokinta bridges patients, verified doctors, and platform administrators through a reliable full-stack relational web platform:
1. **Verified Discovery:** Enable patients to search and filter admin-verified doctors and consultation services by specialty, city, consultation mode (`in_person`, `online`, `both`), fee range, and live slot availability.
2. **Zero Double-Booking:** Enforce strict server-side and MySQL database-level conflict prevention using InnoDB row locks (`SELECT ... FOR UPDATE`) and a unique active-slot constraint (`active_slot_id`), plus cross-doctor patient overlap detection.
3. **Structured Role Portals:** Provide dedicated authenticated workspaces for **Patients** (booking, history, 2-hour cutoff cancellation), **Doctors** (profile onboarding, services/pricing CRUD, single & bulk availability slot generation, appointment confirmation/completion, and KPI metrics), and **Admins** (doctor license verification, canonical specialties catalog, user status control, and platform SQL aggregations).

## 4. Target Users & Roles
| Role | Capabilities |
| :--- | :--- |
| **Patient** | Self-registers, discovers verified doctors & services, books open slots, views upcoming/past consultations and online meeting links, cancels bookings up to 2 hours before start time. |
| **Doctor** | Self-registers, submits medical license & specialties for verification, manages consultation services/fees, generates concrete availability slots, confirms/completes/cancels appointments, views dashboard KPIs. |
| **Admin** | Seeded system administrator (never publicly self-registered); verifies/suspends doctor profiles, manages official specialties, activates/deactivates accounts, and monitors platform-wide appointments & KPIs. |

## 5. Technical Architecture Summary
- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4 (OKLCH Light/Dark theme) + React Router + Axios + TanStack Query + Zod.
- **Backend:** Node.js + Express.js + TypeScript + Drizzle ORM (`mysql2`) + Zod + bcrypt + JWT (`jsonwebtoken`).
- **Database:** Normalized MySQL 8 schema with 7 tables (`users`, `provider_profiles`, `specialties`, `provider_specialties`, `services`, `availability_slots`, `appointments`).
- **Hosting Targets:** Vercel (`frontend/`), Render (`backend/`), and Aiven/Railway Managed MySQL.
