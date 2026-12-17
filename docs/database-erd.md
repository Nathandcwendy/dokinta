# Dokinta — Relational Database Design & ERD (MySQL)

This document captures the approved MySQL database design for **Dokinta** (ADR-012 & ADR-013), covering 7 normalized InnoDB tables with `1:1`, `1:N`, and `M:N` relationships, foreign-key integrity, composite indexes, non-1 `AUTO_INCREMENT` offsets for sensitive tables, and double-booking safeguards.

## Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| PROVIDER_PROFILES : "has 1:1 doctor profile"
    USERS ||--o{ APPOINTMENTS : "books as patient"
    USERS ||--o{ PROVIDER_PROFILES : "verifies as admin"
    PROVIDER_PROFILES ||--o{ PROVIDER_SPECIALTIES : "has"
    SPECIALTIES ||--o{ PROVIDER_SPECIALTIES : "categorizes"
    PROVIDER_PROFILES ||--o{ SERVICES : "offers"
    PROVIDER_PROFILES ||--o{ AVAILABILITY_SLOTS : "publishes"
    PROVIDER_PROFILES ||--o{ APPOINTMENTS : "receives"
    SERVICES ||--o{ APPOINTMENTS : "booked for"
    AVAILABILITY_SLOTS ||--o{ APPOINTMENTS : "allocated to"

    USERS {
        int id PK "AUTO_INCREMENT=10481"
        varchar full_name
        varchar email UK
        varchar password_hash
        varchar phone
        enum role "patient | doctor | admin"
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    PROVIDER_PROFILES {
        int id PK "AUTO_INCREMENT=20731"
        int user_id UK, FK
        varchar license_number UK
        varchar qualifications
        smallint years_of_experience
        text bio
        varchar clinic_name
        varchar clinic_address
        varchar city
        enum verification_status "pending | verified | suspended"
        int verified_by FK
        datetime verified_at
    }

    SPECIALTIES {
        int id PK "AUTO_INCREMENT=101"
        varchar name UK
        varchar slug UK
        varchar description
    }

    PROVIDER_SPECIALTIES {
        int provider_profile_id PK, FK
        int specialty_id PK, FK
    }

    SERVICES {
        int id PK "AUTO_INCREMENT=30641"
        int provider_profile_id FK
        varchar title
        text description
        smallint duration_minutes "CHECK > 0"
        decimal fee_amount "CHECK >= 0"
        char currency "DEFAULT NGN"
        enum consultation_mode "in_person | online | both"
        boolean is_active
    }

    AVAILABILITY_SLOTS {
        int id PK "AUTO_INCREMENT=40911"
        int provider_profile_id FK
        datetime start_time "UTC"
        datetime end_time "UTC, CHECK > start_time"
        enum status "available | booked | blocked"
    }

    APPOINTMENTS {
        int id PK "AUTO_INCREMENT=51291"
        int patient_id FK
        int provider_profile_id FK
        int service_id FK
        int availability_slot_id FK
        int active_slot_id UK "STORED GENERATED"
        enum consultation_mode "in_person | online"
        datetime start_time "Snapshot UTC"
        datetime end_time "Snapshot UTC"
        decimal fee_amount "Snapshot"
        char currency
        enum status "pending | confirmed | completed | cancelled"
        text patient_notes
        varchar meeting_link
        varchar cancellation_reason
        int cancelled_by FK
        datetime cancelled_at
    }
```

## Key Integrity & Concurrency Safeguards

1. **Non-1 `AUTO_INCREMENT` Starting Offsets (ADR-013):** Sensitive tables start at non-round offsets (`users = 10481`, `provider_profiles = 20731`, `services = 30641`, `availability_slots = 40911`, `appointments = 51291`) so sequential integer IDs do not casually expose record counts.
2. **Double-Booking Prevention (Belt + Suspenders):**
   - **Row-level transaction lock:** Booking runs inside a MySQL transaction calling `SELECT ... FROM availability_slots WHERE id = ? FOR UPDATE`, validating slot availability, future start time, verified active doctor, and zero overlapping active appointments for the patient across any doctor before atomically inserting `appointments` and marking the slot `booked`.
   - **Database unique constraint:** `active_slot_id` is a stored generated column (`IF(status IN ('pending','confirmed'), availability_slot_id, NULL)`) with `UNIQUE KEY uq_appointments_active_slot (active_slot_id)`. Because MySQL permits multiple `NULL`s in a unique index, historical cancelled rows can coexist on a slot while at most **one** active booking can ever exist for that slot.
3. **Immutable Booking Snapshots:** `appointments` snapshots `start_time`, `end_time`, `fee_amount`, and `currency` at booking time so later doctor price updates never corrupt past booking records.
4. **Source of Truth:** See [schema.ts](../backend/src/db/schema.ts) and [0000_initial_schema.sql](../backend/drizzle/0000_initial_schema.sql).
