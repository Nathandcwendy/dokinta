# Dokinta — UX Flows, Wireframes & Responsive Interface Guide

## 1. User Journey Overview

```mermaid
flowchart LR
    A["Landing Page (/)"] --> B["Search Doctors (/doctors) or Services (/services)"]
    B --> C["Doctor Detail & Live Slot Picker (/doctors/:id)"]
    C --> D{"Authenticated Patient?"}
    D -- No --> E["Sign In / Register (/login, /register)"]
    E --> C
    D -- Yes --> F["Atomic Booking Transaction (POST /appointments)"]
    F --> G["Patient Appointments (/patient/appointments)"]
    G --> H["Doctor Reviews & Confirms (/doctor/appointments)"]
    H --> I["Consultation Completed or Cancelled (Releases Future Slot)"]
```

## 2. Key Screen Layout Wireframes

### A. Public Landing & Search (`/`)
```text
+-------------------------------------------------------------------+
| [Logo] Dokinta       Find Doctors   Services      [Theme] [SignIn]|
+-------------------------------------------------------------------+
|               Verified Doctors · Zero Double-Booking              |
|            Book trusted doctor consultations in minutes.          |
|  +-------------------------------------------------------------+  |
|  | [Keyword Input] | [Specialty v] | [Mode v] | [  Search   ] |  |
|  +-------------------------------------------------------------+  |
|  Popular: (Cardiology) (Pediatrics) (Dermatology) (General)       |
+-------------------------------------------------------------------+
|  [Verified Credentials]  [Conflict-Free Slots]  [In-Person/Online]|
+-------------------------------------------------------------------+
|  Featured Verified Doctors (3-col Desktop / 1-col Mobile)         |
|  [Dr. Card 1]           [Dr. Card 2]           [Dr. Card 3]       |
+-------------------------------------------------------------------+
```

### B. Doctor Detail & Live Booking (`/doctors/:id`)
```text
+-------------------------------------------------------------------+
| <- Back to doctors directory                                      |
+-----------------------------------+-------------------------------+
| LEFT COLUMN (7 cols)              | RIGHT COLUMN (5 cols, sticky) |
| [Doctor Header + Verified Badge]  | 2. Choose an Available Slot   |
| Specialties · Bio · Clinic · Exp  |  Mon, Dec 21                  |
|                                   |  [09:00-09:30] [10:00-10:30]  |
| 1. Select Consultation Service    |  [11:00-11:30]                |
|  (*) Cardiology Consult  ₦25,000  |  Mode: [Online] [In-Person]   |
|  ( ) BP Follow-up        ₦15,000  |  Notes: [Textarea]            |
|                                   |  [ Confirm Booking · ₦25,000 ]|
+-----------------------------------+-------------------------------+
```

### C. Role-Protected Portals (`/patient/*`, `/doctor/*`, `/admin/*`)
```text
+--------------------+----------------------------------------------+
| SIDEBAR (256px)    | TOP BAR: [Mobile Menu] Browse Directory [Sun]|
| (Drawer on Mobile) +----------------------------------------------+
| Dokinta [Role]     | Page Title + Primary CTA / Status Filter     |
| > Dashboard        | +-----------+ +-----------+ +--------------+ |
|   Appointments     | | KPI Card  | | KPI Card  | | KPI Card     | |
|   Slots            | +-----------+ +-----------+ +--------------+ |
|   Services         | [Data Cards / Responsive Table / Skeleton]   |
|   Profile          | [Pagination Controls]                        |
| [User + Sign Out]  |                                              |
+--------------------+----------------------------------------------+
```

## 3. Design System & Mandatory UI States (ADR-019)
- **Theme:** Tailwind CSS v4 OKLCH tokens with Mint/Emerald primary (`--primary`), crisp neutral light & dark surfaces, `Outfit` typography, and Lucide icons.
- **Responsive Breakpoints:** Mobile-first (`sm` 640px, `md` 768px, `lg` 1024px sidebar transition, `xl` 1280px).
- **Explicit Data States:** Every view renders `LoadingSkeleton` while fetching, `EmptyState` when zero results match, `Alert` with Retry action on network/server failure, and conflict-aware slot refetching on `409 SLOT_ALREADY_BOOKED`.
