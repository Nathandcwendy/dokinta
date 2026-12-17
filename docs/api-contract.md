# Dokinta — REST API Contract (`/api/v1`)

All endpoints return JSON using `camelCase` field names.

- **Success envelope:** `{ "data": <object | array> }` or `{ "data": [...], "meta": { "page": 1, "limit": 12, "total": 42, "totalPages": 4 } }`
- **Error envelope:** `{ "error": { "code": "ERROR_CODE", "message": "Human readable message", "details"?: [{ "field": "...", "message": "..." }] } }`
- **Authentication:** `Authorization: Bearer <jwt>` (issued on `/auth/register` and `/auth/login`, default expiry `24h`).

---

## Health

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Server & MySQL connectivity check (`200` ok / `503` degraded) |

## Authentication (`/api/v1/auth`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a `patient` or `doctor` account (returns `{ user, token }`) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate with email + password (returns `{ user, token }`) |
| `GET` | `/api/v1/auth/me` | Authenticated | Return current user profile (+ doctor profile summary if `doctor`) |
| `PATCH` | `/api/v1/auth/me` | Authenticated | Update own `fullName` and/or `phone` |

## Specialties (`/api/v1/specialties`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/specialties` | Public | List canonical medical specialties |
| `POST` | `/api/v1/specialties` | Admin | Create a specialty (`name`, `description?`) |
| `PATCH` | `/api/v1/specialties/:id` | Admin | Update a specialty |
| `DELETE` | `/api/v1/specialties/:id` | Admin | Delete an unused specialty (`409 RESOURCE_IN_USE` if linked to doctors) |

## Doctors & Discovery (`/api/v1/doctors`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/doctors` | Public | Search/filter verified doctors (`q`, `specialtyId`, `city`, `mode`, `minFee`, `maxFee`, `availableOnly`, `sort`, `page`, `limit`) |
| `GET` | `/api/v1/doctors/:id` | Public | Verified doctor detail with specialties, active services, and upcoming available slots |
| `GET` | `/api/v1/doctors/:id/slots` | Public | Upcoming `available` slots for a verified doctor (`from?`, `to?`) |
| `GET` | `/api/v1/doctors/me/profile` | Doctor | Fetch own doctor profile (including `pending` or `suspended`) |
| `PUT` | `/api/v1/doctors/me/profile` | Doctor | Create or update own doctor profile and M:N specialties |
| `GET` | `/api/v1/doctors/me/dashboard` | Doctor | SQL-aggregated doctor booking KPIs, open slot count, and completed revenue |
| `GET` | `/api/v1/doctors/me/services` | Doctor | List all own consultation services |
| `POST` | `/api/v1/doctors/me/services` | Doctor | Create a consultation service |
| `PATCH` | `/api/v1/doctors/me/services/:id` | Doctor | Update own consultation service |
| `DELETE` | `/api/v1/doctors/me/services/:id` | Doctor | Delete unused service or softly deactivate if referenced by appointments |
| `GET` | `/api/v1/doctors/me/slots` | Doctor | List own availability slots (`status?`, `from?`, `to?`) |
| `POST` | `/api/v1/doctors/me/slots` | Doctor | Create a future non-overlapping slot |
| `POST` | `/api/v1/doctors/me/slots/bulk` | Doctor | Bulk-generate contiguous fixed-duration slots across a future time window |
| `PATCH` | `/api/v1/doctors/me/slots/:id` | Doctor | Block/unblock or adjust an unbooked slot |
| `DELETE` | `/api/v1/doctors/me/slots/:id` | Doctor | Delete an unbooked slot (blocks instead if referenced by past appointments) |

## Services Discovery (`/api/v1/services`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/services` | Public | Search active consultation services from verified doctors (`q`, `specialtyId`, `doctorId`, `mode`, `minFee`, `maxFee`, `sort`, `page`, `limit`) |

## Appointments (`/api/v1/appointments`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/appointments` | Patient | Book an available future slot atomically (`serviceId`, `availabilitySlotId`, `consultationMode`, `patientNotes?`) |
| `GET` | `/api/v1/appointments` | Authenticated | Role-scoped appointments (`status?`, `timeframe=upcoming|past`, `page`, `limit`) |
| `GET` | `/api/v1/appointments/:id` | Owner / Admin | View single appointment details |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Transition `pending → confirmed` (optional `meetingLink`) or `confirmed → completed` |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner / Admin | Cancel appointment (enforces 2h cutoff for patients) and release future slot back to `available` |

## Admin Oversight (`/api/v1/admin`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/overview` | Admin | Platform-wide SQL aggregations (`COUNT`, `SUM`, `AVG`) |
| `GET` | `/api/v1/admin/doctors` | Admin | Paginated doctor verification queue (`verificationStatus?`, `q?`, `page`, `limit`) |
| `PATCH` | `/api/v1/admin/doctors/:id/verification` | Admin | Set doctor `verificationStatus` (`pending`, `verified`, `suspended`) |
| `GET` | `/api/v1/admin/users` | Admin | Paginated user directory (`role?`, `isActive?`, `q?`, `page`, `limit`) |
| `PATCH` | `/api/v1/admin/users/:id/status` | Admin | Activate or deactivate a user account (prevents self-deactivation) |
