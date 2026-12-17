# Dokinta — Capstone Presentation & Live Evaluation Guide

Use this checklist when demonstrating Dokinta and answering live code/SQL questions during evaluation (5% rubric weight + technical defense).

## 1. End-to-End Request Trace (Booking Flow)
Be ready to trace a booking request cleanly across every layer:
1. **React UI ([DoctorDetailPage.tsx](../frontend/src/features/doctors/DoctorDetailPage.tsx)):** Patient selects a service, slot, and consultation mode → triggers TanStack Query `useMutation` calling `appointmentsApi.book(...)`.
2. **Centralized API Client ([client.ts](../frontend/src/api/client.ts)):** Axios attaches `Authorization: Bearer <token>` and sends `POST /api/v1/appointments`.
3. **Express Router & Middleware ([appointment.routes.ts](../backend/src/routes/appointment.routes.ts)):** Runs `authenticate` (verifies JWT + checks `users.is_active === true`), `requireRole('patient')`, and `validateRequest({ body: createAppointmentSchema })`.
4. **Controller ([appointment.controller.ts](../backend/src/controllers/appointment.controller.ts)):** Extracts typed `req.validated.body` and delegates to `appointmentService.bookAppointment`.
5. **Service Transaction ([appointment.service.ts](../backend/src/services/appointment.service.ts)):** Opens `db.transaction`, locks slot row (`FOR UPDATE`), checks future time, verified active doctor, service match, and patient time overlap across all doctors, inserts `appointments`, and sets `availability_slots.status = 'booked'`.
6. **MySQL Safety Net ([0000_initial_schema.sql](../backend/drizzle/0000_initial_schema.sql)):** Generated column `active_slot_id` + `UNIQUE KEY uq_appointments_active_slot` guarantees the database engine itself rejects concurrent double-bookings.

## 2. Raw MySQL Equivalents for Live SQL Questions

### A. Find Verified Doctors by Specialty with Fee Range & Open Slot Count
```sql
SELECT
  pp.id,
  u.full_name,
  pp.city,
  MIN(s.fee_amount) AS min_fee,
  MAX(s.fee_amount) AS max_fee,
  COUNT(DISTINCT av.id) AS upcoming_slots
FROM provider_profiles pp
INNER JOIN users u ON u.id = pp.user_id
INNER JOIN provider_specialties ps ON ps.provider_profile_id = pp.id
INNER JOIN specialties sp ON sp.id = ps.specialty_id
LEFT JOIN services s ON s.provider_profile_id = pp.id AND s.is_active = TRUE
LEFT JOIN availability_slots av
  ON av.provider_profile_id = pp.id
  AND av.status = 'available'
  AND av.start_time > UTC_TIMESTAMP()
WHERE pp.verification_status = 'verified'
  AND u.is_active = TRUE
  AND sp.slug = 'cardiology'
GROUP BY pp.id, u.full_name, pp.city
ORDER BY min_fee ASC
LIMIT 12 OFFSET 0;
```

### B. Check Cross-Doctor Patient Time Overlap (Permits Back-to-Back Bookings)
```sql
SELECT id
FROM appointments
WHERE patient_id = ?
  AND status IN ('pending', 'confirmed')
  AND start_time < ? -- new slot end_time
  AND end_time > ?   -- new slot start_time
LIMIT 1;
```

### C. Doctor Revenue & Status Aggregation (Dashboard KPIs)
```sql
SELECT
  COUNT(*) AS total_appointments,
  SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_requests,
  SUM(CASE WHEN status = 'completed' THEN fee_amount ELSE 0 END) AS completed_revenue,
  AVG(fee_amount) AS avg_consultation_fee
FROM appointments
WHERE provider_profile_id = ?;
```

## 3. Live Demo Script (5 Minutes)
1. **Public Discovery:** Open `/` → search verified doctors by specialty/mode → inspect `/doctors/:id`.
2. **Patient Booking:** Register/login as Patient → book an open slot → show it disappears immediately and verify in `/patient/appointments`.
3. **Conflict Proof:** Show Postman test `POST Double-Book Same Slot` returning `409 SLOT_ALREADY_BOOKED`.
4. **Doctor Portal:** Login as Doctor → view SQL-aggregated KPIs on `/doctor/dashboard`, generate bulk slots on `/doctor/slots`, confirm the patient's appointment with a meeting link on `/doctor/appointments`.
5. **Admin Portal:** Login as Admin → show platform aggregations on `/admin/dashboard` and verify/suspend a doctor on `/admin/doctors`.
