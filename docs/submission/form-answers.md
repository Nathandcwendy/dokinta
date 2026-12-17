# Dokinta - Submission Form Answers

---

## Project Title
```text
Dokinta - Doctor Consultation Booking Platform
```

---

## Project Description
```text
Dokinta is a web application for finding doctors and booking medical consultations. It was built for the TECH4YOUTH Full-Stack Web Development Capstone (Project 3). The app supports three user roles: patients, doctors, and admins.

Patients can search for verified doctors, filter by specialty, city, price, or consultation type (in-person or online), view available time slots, book appointments, and cancel them if needed. Doctors can set up their profiles, list the consultation services they offer with prices, create available time slots, and confirm, complete, or cancel incoming bookings. Admins verify new doctor accounts before they appear in public search results, manage the list of medical specialties, and monitor users and bookings across the platform.

The backend uses MySQL transactions and database constraints so two patients cannot book the same time slot at once, and patients cannot book two appointments at the same time.
```

---

## Problem Statement
```text
Booking a doctor's appointment is still mostly done through phone calls, text messages, or walking into a clinic. Patients often do not know which doctors are available, how much a consultation costs, or whether a doctor's details are up to date. On the doctor's side, managing schedules manually makes it easy to double-book patients or lose track of appointment requests. Dokinta addresses this by putting doctor discovery, slot management, and appointment booking in one place.
```

---

## Project Objectives
```text
- Build a web platform where patients can search and filter verified doctors and consultation services by specialty, location, price, and consultation mode (in-person or online).
- Allow doctors to manage their profiles, consultation services, fees, and available time slots, including generating multiple slots at once.
- Implement user authentication and role-based access control for patients, doctors, and admins.
- Prevent double-booking, past-time bookings, and overlapping appointments using backend validation and MySQL transactions.
- Track appointment statuses from pending to confirmed, completed, or cancelled, and release cancelled future slots automatically.
- Provide basic dashboards for doctors and admins to view booking counts and totals from the database.
```

---

## Tools, Technologies and Platforms Used

### Standard Version
```text
Frontend: React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Axios, Zod
Backend: Node.js, Express.js, TypeScript, Drizzle ORM, mysql2, bcrypt, JSON Web Tokens (JWT), Zod
Database: MySQL 8
Testing & Tools: Vitest, Supertest, Postman, ESLint, Prettier
Platforms: Git, GitHub, Railway (for hosting the frontend, backend, and MySQL database)
```

### Single-Line Version
```text
React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Axios, Node.js, Express.js, Drizzle ORM, mysql2, MySQL, Zod, bcrypt, JWT, Vitest, Supertest, Postman, ESLint, Prettier, Git, GitHub, Railway
```

---

## Demonstration Link
```text
https://dokinta-web-production.up.railway.app
```
*(Backend API Health Check: `https://dokinta-api-production.up.railway.app/api/v1/health`)*

---

## Github Repository Link
```text
https://github.com/Nathandcwendy/dokinta
```

---

## Documentation/Report
- File upload: `docs/submission/Dokinta-Project-Report.pdf`
- Link option (after pushing): `https://github.com/Nathandcwendy/dokinta/blob/main/docs/project-report.md`

---

## Supporting Project Files
- ZIP upload: `docs/submission/Dokinta-Supporting-Files.zip`
- Link option: `https://github.com/Nathandcwendy/dokinta/tree/main/docs`

---

## Project Demonstration Video Link
```text
https://dokinta-web-production.up.railway.app/demo.html
```
*(Direct MP4 stream/download URL: `https://dokinta-web-production.up.railway.app/dokinta-demo.mp4`)*

### Simple Video Outline (3-5 mins)
Demo accounts (seeded):
- Patient: `patient.demo@dokinta.health` / `PatientDemo123!`
- Doctor: `amara.okafor@dokinta.health` / `DoctorDemo123!`
- Admin: `admin@dokinta.health` / `ChangeMeAdmin123!`

1. **Home & Search (45s):** Open the site, explain what Dokinta does, filter doctors on `/doctors`, and open a doctor's profile page.
2. **Booking as a Patient (1m):** Log in as the patient, pick a service and time slot, confirm the booking, and show it under `/patient/appointments`. Mention that the booked slot is removed from availability right away.
3. **Doctor Dashboard (1m):** Log in as Dr. Amara Okafor, show the dashboard counts, show the slot management / bulk slot form, and confirm the patient's appointment (adding a meeting link).
4. **Admin Panel (45s):** Log in as the admin, show the overview stats, the doctor verification list, and the user directory.
5. **Wrap-up (30s):** Briefly show the Postman collection or passing tests and share the GitHub repo link.

---

## Additional Reflection Questions

### What challenges did you encounter while working on the project, and how did you address them?
```text
One of the main challenges was preventing double-booking while still allowing a cancelled time slot to be booked again by another patient. A normal unique constraint on the slot ID would block re-booking after a cancellation. I handled this by running bookings inside a MySQL transaction that locks the slot row (SELECT ... FOR UPDATE), checking for overlapping patient appointments, and adding a unique generated column in MySQL that only applies to active (pending or confirmed) bookings.

Another challenge was managing access across three roles (patient, doctor, and admin) and making sure deactivated accounts could not keep using an existing JWT token. I addressed this by checking the user's active status in the backend auth middleware on every protected request and matching those role rules with protected routes in React Router.

Getting deployment right across the React frontend, Express API, and MySQL database also took some work, especially around CORS settings, running migrations automatically, and handling page refreshes on nested React routes. Adding dedicated Railway configs, a pre-deploy migration/seed step, and a small Node server with SPA fallback routing for the frontend build solved those issues.
```

### What did you learn from completing this project?
```text
I learned how to structure a full-stack application into clear layers (routes, controllers, services, and repositories) so business logic and database queries stay separate and easier to debug. Working on the booking flow also gave me a much better understanding of MySQL relationships, transactions, row locking, and why validation needs to happen at both the API and database levels.

On the frontend side, I learned how to connect React cleanly to a REST API using TypeScript, Axios, Zod, and TanStack Query so the UI updates automatically after actions like booking or cancelling a slot. I also saw how helpful automated tests and Postman collections are for catching edge cases early, especially around permissions, cancellation rules, and scheduling conflicts.
```

### How can this project be improved or developed further?
```text
- Add email or SMS notifications and appointment reminders when bookings are created, confirmed, cancelled, or coming up soon.
- Integrate a payment gateway like Paystack or Flutterwave so patients can pay consultation fees online during booking and handle refunds on cancellation.
- Add direct appointment rescheduling and recurring weekly availability schedules so doctors do not have to generate slots manually each week.
- Integrate built-in video consultations instead of relying on doctors to paste external meeting links.
- Add patient ratings and reviews after completed visits, along with optional post-consultation notes or prescriptions.
```
