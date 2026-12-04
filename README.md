# Taurus — Fairytale Nails Salon Management System

Full-stack web application for **Fairytale Nails — Nail Art Studio** (`16 Holy Spirit Drive, Don Antonio, Quezon City`), built with vanilla HTML/CSS/ES modules and **Supabase** (PostgreSQL, Row Level Security, Auth, Storage, Realtime, Edge Functions), deployed on **Vercel**.

---

## Portals & Routes

| Portal | Route (Vercel) | Local File | Who Uses It |
| --- | --- | --- | --- |
| **Customer Portal** | `/` | `web/customer-ui-enhanced.html` | Clients (browse services, book online, upload GCash/Maya receipts, loyalty card, reviews, reschedule) |
| **Staff / Front Desk Portal** | `/staff` | `web/staff-ui-enhanced.html` | Receptionists & Owners covering reception (schedule grid, check-ins, walk-ins, approvals, POS billing, EOD shift closing) |
| **Owner Portal** | `/owner` | `web/owner-ui-enhanced.html` | Salon Owner (dashboard & graphs, daily history, reports, EOD audit, commission payouts, reviews, services/hours/team setup) |

---

## Key Features

### Customer Portal (`/`)
- **Services & Prices** with real studio nail photography, duration estimates, package deals, and VAT-inclusive pricing.
- **Online Booking** with server-side slot locking (`get_available_slots`, `create_booking_hold`), optional nail art reference photo upload, and 15-minute payment hold.
- **GCash & Maya QR Receipt Upload** (₱250 down payment for ₱500+ bookings; full payment under ₱500) with OCR reference number detection and re-upload support if staff requests a clearer screenshot.
- **Digital Loyalty Card** (10-stamp repeating cycle: **5% off on 5th visit**, **10% off on 10th visit**).
- **Verified Reviews & Ratings** on completed visits, displayed on the Home & About Us pages.
- **About Us, FAQ, Privacy Policy (RA 10173)** (`#/privacy`), and **Terms & Booking Policy** (`#/terms`).

### Staff / Front Desk Portal (`/staff`)
- **Front Desk Dashboard** with hourly schedule load graph, status breakdown, live working technicians roster, and today's appointments.
- **Appointments & Walk-In Queue** with **List** and **Technician × Time Schedule Grid** views, instant walk-in check-in (`staff_create_walkin`), customer details modal (notes, phone, nail reference photos, timeline), and staff-initiated rescheduling.
- **Unified Approvals Queue** (`Payment checks` + `Reschedule requests`) with **Approve**, **Ask to re-upload (15m grace)**, and **Reject & cancel**.
- **POS Billing & Receipts** supporting Senior Citizen / PWD (20% + VAT-exempt), Loyalty Card (5% / 10% auto-detected or physical card), and Promo/Manual discounts.
- **End-of-Day (EOD) Shift Closing** comparing expected vs. counted totals across Cash, GCash, Maya, Card, and Bank Transfer.
- **Automatic No-Show Sweep** for confirmed bookings past their scheduled time + grace period.

### Owner Portal (`/owner`)
- **Salon Overview Dashboard** with interactive revenue trend & top services graphs, clickable **Detailed Executive Report**, working technicians roster, and today's appointments.
- **Daily History** screen showing every transaction, customer, appointment, and EOD shift closing for any date (printable).
- **Reports & EOD Audit** including standalone walk-in sales, EOD shift closing variance audit, and public review moderation (**Show / Hide**).
- **Commission Reports & Payout Tracking** per technician with per-technician star ratings, CSV export, print, and **Mark as Paid** payout history.
- **Salon Setup** (tabbed Services & Prices, Operating Hours / Days Off / Auto No-Show Grace Period, GCash/Maya QR & Contact Details, Gallery, Staff & Technicians, JSON Backup).

---

## Project Structure

```text
Taurus/
├── vercel.json                     # Vercel routing (/ , /staff , /owner) & security headers
├── schema/                         # Reference schema snapshot
├── supabase/
│   ├── migrations/                 # Ordered SQL migrations (20260101000008 .. 20260101000031)
│   └── functions/
│       └── send-notification/      # Optional Resend email notification Edge Function
└── web/
    ├── customer-ui-enhanced.html
    ├── staff-ui-enhanced.html
    ├── owner-ui-enhanced.html
    ├── css/                        # Portal stylesheets
    ├── img/                        # Studio nail photography & logos
    └── js/
        ├── config.js               # Public Supabase URL & publishable/anon key
        ├── client.js               # Per-portal isolated Supabase client
        ├── auth.js, booking.js, catalog.js, receipts.js, phonebook.js, staff.js, owner.js, realtime.js
        └── pages/                  # Portal boot/init/page scripts & shared modals
```

---

## Setup & Deployment

### 1. Supabase Database Migrations
Run the SQL migrations in `supabase/migrations/` in numeric order (`0008` through `0031`) inside the **Supabase SQL Editor**:
- `0026_priority1_salon_flow.sql` — Staff reschedule & receipt re-upload grace window
- `0027_priority2_pos_eod.sql` — POS discounts (Senior/PWD, Promo) & EOD shift closings
- `0028_walkin_now_booking.sql` — Instant in-person walk-in check-in
- `0029_auto_noshow.sql` — Automatic no-show sweep + configurable grace period + `pg_cron`
- `0030_facebook_studio_info.sql` — Official Don Antonio QC address, Facebook link & `10:00 AM–6:30 PM` hours
- `0031_reviews_loyalty_payouts.sql` — Reviews & ratings, Loyalty Card (5%/10%), and Commission Payout tracking
- `0032_appointment_reminders.sql` — Automated 24-hour appointment reminders + hourly `pg_cron` job

### 2. Automated Verification
Run the built-in smoke test suite to check JS syntax, `vercel.json` routes & CSP, HTML metadata, asset links, and regression guards:
```bash
node scripts/verify.mjs
```

### 2. Optional Email Notifications (Edge Function)
Deploy `supabase/functions/send-notification`, set `RESEND_API_KEY` and `MAIL_FROM` in Supabase Secrets, and create a Database Webhook on `public.notifications` (`INSERT`) pointing to the function.

### 3. Local Preview
Serve the `web/` folder over HTTP (ES modules require an HTTP server, not `file://`):
```bash
npx serve web -l 8080
```
Then open:
- `http://localhost:8080/customer-ui-enhanced.html`
- `http://localhost:8080/staff-ui-enhanced.html`
- `http://localhost:8080/owner-ui-enhanced.html`

### 4. Production Deployment (Vercel)
Connect the repository to Vercel — `vercel.json` automatically serves `web/` with clean URLs (`/`, `/staff`, `/owner`).
