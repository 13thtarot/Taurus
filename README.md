# Taurus — Fairytale Nails Salon Management System

Full-stack web application for **Fairytale Nails — Nail Art Studio** (`16 Holy Spirit Drive, Don Antonio, Quezon City`), built with vanilla HTML/CSS/ES modules and **Supabase** (PostgreSQL, Row Level Security, Auth, Storage, Realtime, Edge Functions), deployed on **Vercel**.

---

## Portals & Routes

| Portal | Route (Vercel) | Local File | Who Uses It |
| --- | --- | --- | --- |
| **Customer Portal** | `/` | `web/customer-ui-enhanced.html` | Clients (browse services, book online, upload GCash receipts, loyalty card, reviews, reschedule) |
| **Staff / Front Desk Portal** | `/staff` | `web/staff-ui-enhanced.html` | Receptionists & Owners covering reception (Active Queue, check-ins, walk-ins, approvals, billing, EOD shift closing) |
| **Owner Portal** | `/owner` | `web/owner-ui-enhanced.html` | Salon Owner (dashboard & graphs, daily history, customer records, reports, EOD audit, commissions, audit log, salon setup) |

### Single sign-in
Everyone signs in from one page, `/#/login`, with one shared Supabase Auth session, and is sent to the right place by role:
- **Owners** go to `/owner` and stay signed in when they open `/staff` (Front Desk) or the public site.
- **Staff** go to `/staff` and are kept out of `/owner`.
- **Customers** stay on the customer site; visiting `/staff` or `/owner` sends them back to `/` without signing them out.
- Signed-out visits to `/staff` or `/owner` (and sign-outs from them) go to `/#/login`.

---

## Key Features

### Customer Portal (`/`)
- **Services & Prices** with real studio nail photography, duration estimates, package deals, and prices with no VAT added.
- **Online Booking** with server-side slot locking (`get_available_slots`, `create_booking_hold`), optional nail art reference photo upload, and 15-minute payment hold.
- **GCash-only Receipt Upload** (₱250 down payment for ₱250+ bookings; full payment under ₱250; on a loyalty reward visit the 5% / 10% comes off a full payment). The 13-digit numeric GCash reference number is read from the screenshot on the customer's device (OCR, including dark-mode screenshots) and can always be corrected by hand. Re-upload is supported if staff ask for a clearer screenshot.
- **Profile pictures**, booking details with the uploaded receipt, and a GPS map of the studio on the Home and About Us pages.
- **Digital Loyalty Card** (10-stamp repeating cycle: **5% off on 5th visit**, **10% off on 10th visit**). A reward that couldn't be taken off because that visit was already paid in full in advance is kept for the next visit.
- **Verified Reviews & Ratings** on completed visits, displayed on the Home & About Us pages.
- **About Us, FAQ, Privacy Policy (RA 10173)** (`#/privacy`), and **Terms & Booking Policy** (`#/terms`).

### Staff / Front Desk Portal (`/staff`)
- **Front Desk Dashboard** with hourly schedule load graph, status breakdown, live working technicians roster, and today's appointments.
- **Active Queue**: one list for booked appointments and walk-ins (no separate POS button). Walk-ins start In Service right away with **Start Service** (no station has to be picked first), within operating hours and capacity (`staff_create_walkin`).
- **Appointments** with customer details (notes, phone, nail reference photos, timeline), staff-initiated rescheduling, and scheduled bookings for walk-in customers without an account (down payment or full payment).
- **Unified Approvals Queue** (`Payment checks` + `Reschedule requests`) with **Approve**, **Ask to re-upload (15m grace)**, and **Reject & cancel**.
- **Billing & Receipts** for Cash and counter GCash (counter GCash requires the 13-digit reference number, printed on the receipt). Cash tendered and change are saved, so reprinted receipts match.
- **Loyalty-only discounts** (5% on the 5th visit, 10% on the 10th), checked in the database. Walk-in visits count toward the card by mobile number; past walk-in bookings are not attached to an account automatically (that exposed other people's records).
- **Billing checks** in the database: price inside the service's range, a technician on every line, no edits after a counter payment. Billing a booking that hasn't started moves it to In Service.
- **End-of-Day (EOD) Shift Closing** comparing expected vs. counted Cash and GCash.
- **Automatic No-Show Sweep** for confirmed bookings past their scheduled time + grace period, with same-day **reopen** for accidental no-shows (deposit kept). Billed bookings are never marked no-show, and a booking whose receipt is still waiting stays in Approvals (the customer is told once).
- Owner and Staff portals stay in sync live (`js/sync.js`), including technician shift toggles.

### Owner Portal (`/owner`)
- **Salon Overview Dashboard** with interactive revenue trend & top services graphs, clickable **Detailed Executive Report**, working technicians roster, and today's appointments.
- **Daily History** screen showing every transaction, customer, appointment, and EOD shift closing for any date (printable).
- **Active Queue, Appointments, Approvals and Billing**, so the owner can run the front desk directly.
- **Customer Records** with Today / Weekly / History tabs, filters, and a customer profile drawer.
- **Reports & EOD Audit** including walk-in sales, EOD shift closing variance audit, and public review moderation (**Show / Hide**).
- **Commission Reports & Payout Tracking** per technician with per-technician star ratings, CSV export, print, and **Mark as Paid** payout history.
- **Audit Log** of staff and owner actions.
- **Salon Setup** (Services & Prices, Operating Hours / Days Off / Auto No-Show Grace Period, GCash QR & Contact Details, Gallery, Staff & Technicians with multiple specialties, JSON Backup).

---

## Project Structure

```text
Taurus/
├── vercel.json                     # Vercel routing (/ , /staff , /owner), redirects & security headers
├── schema/                         # Reference schema snapshot
├── scripts/
│   └── verify.mjs                  # Smoke tests & regression checks
├── supabase/
│   ├── migrations/                 # Ordered SQL migrations (20260101000008 .. 20260101000042)
│   └── functions/
│       └── send-notification/      # Emails booking notices (confirmed, cancelled, reminders) via Gmail SMTP or Resend
└── web/
    ├── customer-ui-enhanced.html
    ├── staff-ui-enhanced.html
    ├── owner-ui-enhanced.html
    ├── 404.html
    ├── css/                        # Portal stylesheets
    ├── img/                        # Studio nail photography & logos
    └── js/
        ├── config.js               # Public Supabase URL & publishable/anon key
        ├── client.js               # Shared Supabase client (one sign-in for all portals)
        ├── sync.js                 # Live Owner ↔ Staff state sync
        ├── icons.js                # Inline Lucide icons & file drop zones
        ├── auth.js, booking.js, catalog.js, receipts.js, phonebook.js, staff.js, owner.js, realtime.js, loader.js
        └── pages/                  # Portal boot/init/page scripts & shared modals
```

---

## Setup & Deployment

### 1. Supabase Database Migrations
Run the SQL migrations in `supabase/migrations/` in numeric order (`0008` through `0042`) inside the **Supabase SQL Editor**. Recent ones:
- `0024_downpayment_threshold.sql` — Full payment under ₱500, ₱250 down payment from ₱500
- `0025_profile_pictures.sql` — Customer profile pictures (`avatars` storage bucket)
- `0026_priority1_salon_flow.sql` — Staff reschedule & receipt re-upload grace window
- `0027_priority2_pos_eod.sql` — POS discounts (Senior/PWD, Promo) & EOD shift closings
- `0028_walkin_now_booking.sql` — Instant in-person walk-in check-in
- `0029_auto_noshow.sql` — Automatic no-show sweep + configurable grace period + `pg_cron`
- `0030_facebook_studio_info.sql` — Official Don Antonio QC address, Facebook link & `10:00 AM–6:30 PM` hours
- `0031_reviews_loyalty_payouts.sql` — Reviews & ratings, Loyalty Card (5%/10%), and Commission Payout tracking
- `0032_appointment_reminders.sql` — Automated 24-hour appointment reminders + hourly `pg_cron` job
- `0033_logic_integrity_fixes.sql` — Loyalty-only discounts, cash tendered/change on receipts, walk-in hours & capacity check, no-show reopen, early completion frees the slot
- `0034_gcash_only_and_flow_fixes.sql` — GCash-only payments, strict 13-digit reference number, customers can read their own receipts
- `0035_phone_loyalty_and_counter_gcash_ref.sql` — Walk-in loyalty by mobile number and 13-digit reference for counter GCash (its auto-link on sign-up is removed in 0038)
- `0036_google_oauth_profile_sync.sql` — Google sign-in fills in the customer's profile
- `0037_no_double_booking_no_vat.sql` — A customer can't book two overlapping appointments; VAT removed (0%)
- `0038_billing_loyalty_receipt_fixes.sql` — Billing checks restored and billing moves a booking to In Service; billed bookings never become no-shows; receipts still waiting stay in Approvals after the booking time; loyalty reward on full online payments and kept after a prepaid visit; phone-number auto-link removed. Run it before deploying the matching site changes.
- `0039_realtime_settings_catalog.sql` — Live updates for services, technicians, business settings, days off, gallery, end-of-day closings and reviews
- `0040_two_hour_reminders.sql` — A second reminder about 2 hours before the booking (the day-before one stays); the reminder job runs every 15 minutes
- `0041_services_through_lunch.sql` — Long services may run through the lunch break; a booking just can't start during lunch
- `0042_downpayment_from_250.sql` — Down payment threshold lowered to ₱250: under ₱250 is paid in full, ₱250 and up may pay the down payment

### 2. Automated Verification
Run the built-in smoke test suite to check JS syntax, `vercel.json` routes & CSP, HTML metadata, asset links, and regression guards:
```bash
node scripts/verify.mjs
```

### 3. Email Notifications (Edge Function)
Every in-app notice (booking confirmed, cancelled by the salon, the day-before and 2-hour reminders, rescheduled, receipt ready) can also be emailed:
1. Deploy `supabase/functions/send-notification` (Dashboard → Edge Functions, or `supabase functions deploy send-notification`) with **JWT verification turned off**, since the webhook calls it.
2. Set Secrets: either `SMTP_HOST`=`smtp.gmail.com`, `SMTP_PORT`=`465`, `SMTP_USER` (the Gmail address), `SMTP_PASS` (a Google App password), or `RESEND_API_KEY`; plus `MAIL_FROM` and `SITE_URL`. Optional: `WEBHOOK_SECRET`.
3. Create a Database Webhook on `public.notifications` (`INSERT`) that calls the function (add the `x-webhook-secret` header if you set one).

### 4. Local Preview
Serve the `web/` folder over HTTP (ES modules require an HTTP server, not `file://`):
```bash
npx serve web -l 8080
```
Then open:
- `http://localhost:8080/customer-ui-enhanced.html`
- `http://localhost:8080/staff-ui-enhanced.html`
- `http://localhost:8080/owner-ui-enhanced.html`

### 5. Production Deployment (Vercel)
Connect the repository to Vercel — `vercel.json` automatically serves `web/` with clean URLs (`/`, `/staff`, `/owner`).
