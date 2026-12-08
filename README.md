# Saliera Solutions

**Live App:** [https://food-rescue-mu-eosin.vercel.app/](https://food-rescue-mu-eosin.vercel.app/)

Saliera Solutions is a surplus food coordination platform that connects food donors, NGOs, volunteers, and administrators in one workflow. Instead of simply listing leftover food, it handles partial allocations across multiple organizations, volunteer pickup and food-safety checks, code-verified handovers, and reassignment when a pickup falls through.

---

## How It Works

Every rescue follows a four-stage lifecycle tracked across all dashboards:

1. **Donor Lists Surplus**
   - Restaurants, bakeries, caterers, or event halls create a donation with quantity, food category, storage/packaging details, pickup address, and deadline.
   - Once listed, the matching engine ranks verified NGOs by demand fit, receiving capacity, pickup window, category preference, and proximity. Donors can send offers directly, or leave the listing open for NGOs to claim.

2. **NGO Accepts or Claims**
   - NGOs publish their food demands and capacity, review incoming offers, or browse available listings and claim full or partial quantities.
   - Claiming or accepting a match atomically updates the remaining donation quantity and opens a pickup task for volunteers.

3. **Volunteer Picks Up & Delivers**
   - Volunteers browse open pickup tasks, accept an assignment (which generates a 6-character handover code), and complete a food-safety checklist at pickup (`preparation time`, `storage`, `packaging`, and `contamination` check).
   - At drop-off, the delivery is verified using the handover code and actual delivered quantity, marking the rescue complete and recording the impact.

4. **Admin Oversight & Recovery**
   - Administrators verify new NGO and donor registrations, monitor live operations, review submitted food-safety checks (`approved` or `flagged`), inspect the `rescue_events` audit trail, and reassign cancelled or failed pickups so surplus food isn't wasted.

---

## Key Capabilities

- **Partial & Multi-NGO Allocations:** A single large donation can be split across multiple NGOs based on their active demand and capacity, with transactional locking in PostgreSQL to prevent over-allocation.
- **Role-Based Access & Security:** Separate protected workspaces for `donor`, `ngo`, `volunteer`, and `admin`, backed by Row-Level Security (RLS), server-verified sessions, and `SECURITY DEFINER` RPCs for sensitive state transitions.
- **Handover Verification:** SHA-256 hashed confirmation codes ensure deliveries are only marked complete when verified at handover.
- **Visual Tracking & Analytics:** Live 4-stage rescue pipeline tracker and category/status charts across role dashboards.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Recharts, Lucide Icons
- **Backend & Auth:** Supabase (PostgreSQL, Row-Level Security, Auth, PL/pgSQL RPCs)
- **Deployment:** Vercel

---

## Project Structure

```text
src/
├── app/            # Router, Auth provider, ProtectedRoute
├── components/     # Layout (Sidebar, Topbar) and reusable UI / 2D flow components
├── hooks/          # Auth state and session verification
├── lib/            # Supabase client and utility helpers
├── pages/          # Landing, Auth, and role dashboards (donor, ngo, volunteer, admin)
├── services/       # API & RPC service modules
├── styles/         # Global styles and animations
└── types/          # Database entity types
supabase/
└── migrations/     # SQL schema, RLS policies, and transactional RPCs (001–014)
```

---

## Local Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and add your Supabase project credentials:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Database Migrations

In your Supabase SQL Editor, run the migration files in `supabase/migrations/` in numerical order (`001_initial_schema.sql` through `015_remove_demo_data.sql`) to set up the tables, RLS policies, and transactional RPCs.

### 4. Run Development Server

```bash
npm run dev
```

### 5. Production Build

```bash
npm run build
```

When deploying to Vercel, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Project Settings → Environment Variables**. `vercel.json` is included for client-side SPA routing.
