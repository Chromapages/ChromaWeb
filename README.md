# Chromapages Marketing Website

Chromapages is a premium web design and development studio marketing platform built with Next.js (App Router), TypeScript, Tailwind CSS, and Sanity CMS.

---

## Tech Stack

- **Framework:** [Next.js](https://nextjs.org/) (App Router, Server Components by default)
- **UI & Styling:** [React 19](https://react.dev/), [Tailwind CSS v4](https://tailwindcss.com/)
- **Content Management:** [Sanity CMS v6](https://www.sanity.io/) (`next-sanity`)
- **Typography:** Plus Jakarta Sans (Headings, via `next/font/google`) & Inter (Body, via `@fontsource-variable`)
- **Analytics:** Google Analytics 4 (GA4) with consent management
- **Package Manager:** `pnpm` (>= 11.x)
- **Runtime:** Node.js >= 20.9.0

---

## Quick Start

### 1. Prerequisites

Ensure you have Node.js (>= 20.9.0) and `pnpm` installed:

```bash
node -v
pnpm -v
```

### 2. Installation

```bash
pnpm install
```

### 3. Environment Configuration

The repository is pre-configured with default public identifiers for the Chromapages Sanity dataset. To configure local environment overrides or enable GA4 analytics, create a `.env.local` file:

```bash
cp .env.example .env.local
```

Key environment variables:

| Variable | Description | Default |
|---|---|---|
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Sanity Project ID | `13w6gq5t` |
| `NEXT_PUBLIC_SANITY_DATASET` | Sanity Dataset | `production` |
| `NEXT_PUBLIC_SANITY_API_VERSION` | Sanity API Version | `2026-08-15` |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics 4 ID | *(Optional)* |

> [!NOTE]
> Never commit secrets or API tokens. Sanity project IDs and dataset names are public identifiers.

### Client workspace

`/portal` and `/admin` use Supabase Auth and PostgreSQL. Disable public sign-ups
in the ChromaPages project. Apply `supabase/migrations/` before enabling sign-in
on a host. Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and the server-only
`SUPABASE_SECRET_KEY` there. Use a separate project for preview environments.

Set `PORTAL_ORIGIN` to the host's canonical origin, permit
`<PORTAL_ORIGIN>/api/auth/recovery` in Supabase Auth redirect settings, and configure
SMTP before relying on password reset emails for customers.
Set Supabase's Site URL to the intended portal host. The recovery email template
can include `{{ .Token }}` and link to `{{ .SiteURL }}/reset-password?mode=code`
so recipients can enter the code from any browser.
Set `PRIVATE_PREVIEW=1` on the preview app to require a valid Supabase sign-in
before showing preview pages. Sign-in, recovery, and invitation entry remain accessible.

For first-time setup, create the approved first administrator in Supabase Auth,
then run the SQL below as the database owner. It grants access only to the named,
confirmed Auth account, and only when there are no existing portal users. Replace
`admin@example.com` with the approved email and verify exactly one row is updated.

```sql
with first_admin as (
  select id, lower(email) as email
  from auth.users
  where lower(email) = 'admin@example.com'
    and email_confirmed_at is not null
    and not is_anonymous
)
update public.portal_state p
set revision = revision + 1,
    snapshot = snapshot || jsonb_build_object(
      'organizations', jsonb_build_array(jsonb_build_object(
        'id', 'studio', 'name', 'ChromaPages', 'slug', 'chromapages',
        'createdAt', now(), 'updatedAt', now()
      )),
      'users', jsonb_build_array(jsonb_build_object(
        'uid', a.id, 'email', a.email, 'displayName', 'Studio Admin',
        'currentOrganizationId', 'studio', 'isStaff', true, 'isStudioAdmin', true,
        'createdAt', now(), 'updatedAt', now()
      ))
    )
from first_admin a
where p.id = 1 and p.snapshot->'users' = '[]'::jsonb
  and p.snapshot->'organizations' = '[]'::jsonb;
```

From **Clients & Projects**, create the customer's workspace and project. Then
from **Team Invitations**, select that workspace, create a single-use link, and
share it privately with the intended email recipient. The link creates no public
account and is displayed only when issued. Existing accounts use their current
password when joining another workspace.

### Contact intake and staff inbox

Project Fit uses the existing public `/contact` form. It returns a request
reference after the intake Worker confirms storage in Supabase. Staff manage these
requests at `/portal-admin`, which requires a Supabase staff account. Portal
client accounts cannot read the inbox or its API.

Configure the Next.js host with the server-only `WORKER_URL` (HTTPS origin) and
matching `WORKER_SECRET`. The host must supply the trusted client IP and
enforce shared submission rate limits. Use isolated Worker, Supabase and
Sanity resources for preview where production contains live data; see the
[intake deployment runbook](workers/intake-worker/DEPLOY.md).

### 4. Run Development Server

```bash
pnpm dev
```

- **Website:** [http://localhost:3000](http://localhost:3000)
- **Embedded Sanity Studio:** [http://localhost:3000/studio](http://localhost:3000/studio)

---

## Available Scripts

| Script | Command | Description |
|---|---|---|
| `pnpm dev` | `next dev` | Starts local Next.js development server |
| `pnpm build` | `next build --webpack` | Builds production application bundle |
| `pnpm start` | `next start` | Starts production server after build |
| `pnpm lint` | `eslint .` | Runs ESLint validation across codebase |
| `pnpm sanity` | `next dev` | Serves embedded Sanity Studio at `/studio` |
| `pnpm sanity:seed` | `sanity datasets import ...` | Imports Phase 1 seed data (safe & non-destructive) |
| `pnpm sanity:seed:phase-6` | `sanity datasets import ...` | Imports Phase 6 pages seed data |

---

## Project Structure

```text
├── docs/                      # PRD, design specs, discovery & tracking plans
├── sanity/
│   └── seed/                  # Seed datasets (ndjson)
├── src/
│   ├── app/                   # Next.js App Router (pages, layouts, routes)
│   │   ├── about/             # /about route
│   │   ├── contact/           # /contact route
│   │   ├── industries/        # /industries/[slug] dynamic routes
│   │   ├── insights/          # /insights & /insights/[slug] routes
│   │   ├── process/           # /process route
│   │   ├── services/          # /services/[slug] dynamic routes
│   │   ├── studio/            # /studio embedded Sanity Studio route
│   │   ├── work/              # /work & /work/[slug] case study routes
│   │   ├── layout.tsx         # Root layout (fonts, header, footer, analytics)
│   │   └── page.tsx           # Homepage
│   ├── components/            # Reusable UI components
│   │   ├── analytics/         # GA4 & Consent Banner components
│   │   ├── content/           # Page templates (Industry, Insights, Singleton)
│   │   ├── home/              # Homepage sections & components
│   │   └── offer/             # Service offer templates
│   ├── lib/                   # Utilities (SEO, analytics, formatting)
│   └── sanity/                # Sanity configuration, schemas, queries & client
│       ├── lib/               # Sanity client, queries, and fetch helpers
│       └── schemaTypes/       # Document & object schemas
├── public/                    # Static assets (favicons, logos)
├── AGENTS.md                  # Project rules and conventions for AI agents
├── next.config.ts             # Next.js configuration
├── package.json               # Dependencies and scripts
└── tsconfig.json              # TypeScript configuration
```

---

## Design & Brand Tokens

| Token | Hex / Value | Usage |
|---|---|---|
| **Indigo** | `#2C3892` | Primary brand accent |
| **Teal** | `#23698C` | Secondary brand accent |
| **Off-White** | `#EFEFED` | Surface / background tone |
| **Ink** | `#0F1115` | Text and high-contrast elements |
| **Headings Font** | `Plus Jakarta Sans` | H1–H6 typography |
| **Body Font** | `Inter` | Body copy and UI interfaces |

---

## Standards & Quality Guidelines

- **Accessibility:** Targeted at **WCAG 2.2 AA** (semantic HTML, keyboard navigable, visible focus rings, ARIA labels).
- **Core Web Vitals:** Optimized image loading via `next/image`, font preloading, minimal client JavaScript.
- **Type Safety:** Strict TypeScript across entire stack.
- **Content Authenticity:** No fabricated metrics, testimonials, or unauthorized client assets. Empty states show labeled `[placeholder]` indicators until official CMS records are published.

---

## Documentation

Full project requirements, discovery briefs, and phase plans are located in the [`docs/`](docs/) directory:

- [Product Requirements Document (PRD)](docs/chromapages-prd.md)
- [Website Discovery Brief](docs/Chromapages%20Website%20Discovery%20Brief%20v1.0.md)
- [SEO & Analytics Design](docs/phase-7-seo-analytics-design.md)
- [Tracking Plan](docs/phase-7-tracking-plan.md)
