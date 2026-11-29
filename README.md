This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Use **Node.js 24.x LTS** and npm. From the repository root:

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The homepage is `app/(marketing)/page.tsx`.

### Release check

Use a clean checkout for release evidence. Install from both lockfiles, then run the root gate:

```sh
npm ci
npm ci --prefix workers/intake-worker
npm run check
```

The gate stops on the first failure: it generates Next.js route types, runs TypeScript and lint (including Worker source and tests), runs both test suites, and builds the Next.js app. The tests use local fixtures and in-memory SQLite; the gate does not deploy or verify live bindings. Run with the intended environment on the candidate preview before release; a build without CMS configuration only checks static fallbacks.

This project uses `next/font/local` with the checked-in Montserrat and Inter Latin variable fonts. Builds do not fetch fonts from Google.

## Private component showcase

The development-only `/component-showcase` route displays the real Button, Input,
Textarea, Label and Alert components, with editable, invalid, disabled, read-only,
pending and recovery examples. Paper and Ink sections demonstrate the supported
surface contexts. All examples are synthetic and stay in memory: no inquiry API,
booking, browser storage or provider call is used by the gallery.

It is disabled by default. Enable it only in a loopback-bound development session:

```powershell
$env:CHROMA_COMPONENT_SHOWCASE = "1"
npm run dev -- --hostname 127.0.0.1 --port 3415
```

For a POSIX shell:

```sh
CHROMA_COMPONENT_SHOWCASE=1 npm run dev -- --hostname 127.0.0.1 --port 3415
```

Open `http://127.0.0.1:3415/component-showcase`. Stop that session and unset the
variable when finished (`Remove-Item Env:CHROMA_COMPONENT_SHOWCASE` in PowerShell).
The route returns not-found outside development, without the exact opt-in, or
for a non-loopback Host. It is not in public navigation or the sitemap and has
no-index metadata. Host filtering is not authentication; do not expose this
development server through a tunnel or public proxy.

Use Tab, hover and press to inspect actual states. Pending and recovery controls
switch only the labeled local example; they do not simulate or verify delivery.

## Syntra component preview

The marketing site uses the Syntra-inspired header and homepage hero.
Open `/syntra-demo` for a no-index preview of those same components.

- Hero: `components/ui/syntra-hero.tsx` (default export `SyntraHero`).
- Marketing navigation: `components/global/header.tsx`, fed by the existing navigation source.
- Shared styles: `app/globals.css`; the component also includes scoped `n3-*` CSS.
- Class utility: `cn` from `@/lib/utils`; do not install the unrelated `cn` package.
- Runtime dependencies: `motion` and the existing `lucide-react`.
- Onest font files and their SIL Open Font License: `public/fonts/onest/`.
  Fonts are self-hosted; builds and browsers need no Google Fonts access.

```tsx
import SyntraHero from '@/components/ui/syntra-hero'

export default function Demo() {
  return <SyntraHero />
}
```

TypeScript, Tailwind CSS 4, the `@/*` alias, `components/ui`, and `lib/utils.ts`
are already configured. `components.json` selects the shadcn New York registry
and existing aliases. The owned primitives are adapted to Precision Chroma;
do not rerun initialization or overwrite the current components and theme.
Review new registry components before adapting their token meanings and states.
See [the component foundation](docs/DESIGN.md#component-foundation) for the
Button, field, recovery and surface contracts.

Use one `SyntraHero` per page: the artwork uses fixed SVG IDs. On Home, Explore
services jumps to the Services section; the demo links to the same section.
Hover previews the stack; tap or press Enter to hold it open. The native
“How we build websites” disclosure works without JavaScript. The illustration
has a local pause control and respects reduced motion.

## Work deck preview

Open `/work-deck-demo` for the isolated, no-index preview. `/work` also shows
those credited reference sites until the first approved client case study is
available. They are labelled as examples, not Chromapages client work.
Approved client projects with labelled screenshots use the deck and link to
their internal case studies. Internal concepts and projects without usable
media remain in the regular listing. The deck is a static list on small
screens, in reduced motion, and without JavaScript.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Hostinger

Use the [Hostinger hPanel deployment runbook](docs/deployment.md) for the `marketing-launch` branch, production settings and rollback.

## Request intake

The `/contact` form posts to Next.js at `/api/intake`. Next.js validates the
submission and forwards it to the in-repo [intake Worker](workers/intake-worker/),
which stores the request in Cloudflare D1. A successful response includes a public
`reference` for the receipt; that reference does not grant access to the request
or mean that anyone has reviewed it. The session-protected `/portal-admin` reads
requests and updates status or notes through server-side Next.js routes.

Set `WORKER_URL` to the Worker's HTTPS root and `WORKER_SECRET` to the same
value as the Worker's `INTAKE_SECRET`. Keep both Next.js variables server-only
(no `NEXT_PUBLIC_` prefix); never put a secret in a URL, client bundle, or logs.
D1 retains contact details, messages, and admin notes, so restrict access and set
retention and deletion procedures before accepting real requests. Use synthetic
submissions for local checks; do not send private fields or references to analytics.

For the offline intake checks and separately approved remote operations, see the [Worker runbook](workers/intake-worker/DEPLOY.md).
