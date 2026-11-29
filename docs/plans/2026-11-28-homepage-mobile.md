# Homepage Mobile Implementation Plan

> **For AI:** Execute this plan task-by-task, preserving existing content and behavior.

**Goal:** Make the homepage readable and touch-friendly at 320×568, 375×667, and 425×812 without changing tablet or desktop layouts.

**Architecture:** Extend the existing route-scoped `home.module.css` with a below-640px media query. Reuse the existing homepage markup, native menu disclosure, hero disclosure, and native comparison range; do not introduce new state, dependencies, or hidden content.

**Tech Stack:** Next.js 16 App Router, React 19, CSS Modules, existing Tailwind utilities and Motion components.

---

## 1. Baseline and acceptance

Observed at 320×568: primary hero action ends at y=611, below the viewport; the hero is 1,057px tall. At 375×667 and 425×812 the hero remains about 1,050–1,080px tall. Service and Process bands contain excess vertical spacing. None of the three widths has horizontal document overflow.

Acceptance:

- Primary hero inquiry action fully visible at the top of the 320×568 viewport after loading.
- No horizontal document or text overflow at the three requested sizes or intermediate widths.
- All copy, service outcomes, Process questions, privacy/proof classifications, and inquiry links retained.
- Primary interactive targets remain at least 44px high; body copy remains readable, with 16px minimum main body text.
- Native menu, hero disclosure, and comparison keyboard/pointer interactions continue working.
- Existing 640px-and-up layouts, including laptop refinement, unchanged.

## 2. Implement responsive composition

**Modify:** `app/(marketing)/home.module.css`.

Add `@media (width < 40rem)` rules scoped to `.page`:

- Set 20px mobile gutters and 40px section spacing.
- Use a 32–38px fluid hero heading, 16px heading/intro spacing, 16px intro text with comfortable line height, and 48px full-width actions.
- Lay out standards in two columns on the narrowest phones and three columns from 375px; preserve all five labels and icons.
- Reduce the oversized hero illustration width and negative margins while retaining its full interaction and stage list.
- Use 28–32px fluid section headings, compact service cards with readable summaries, and shorter illustration regions sized to their real content.
- Tighten comparison highlights, Process step/question spacing, and closing inquiry padding. Do not constrain content heights or clip text.

**Modify:** `docs/CHANGELOG.md`: record mobile refinement and viewport scope.

No shared header or workflow changes expected. Fix a shared component only if the actual mobile behavior proves defective.

## 3. Verify once implementation is complete

- Run `npx eslint 'app/(marketing)/page.tsx' --max-warnings=0` and the Impeccable detector on the homepage route and CSS module.
- Run `node --test tests/reveal2.test.cjs` for comparison behavior.
- In the running local app, inspect screenshots at 320×568, 375×667, and 425×812; measure document overflow, primary CTA position, targets, and text bounds.
- Check 360px, 390px, 639px, 640px, 768px, and 1024px boundaries for layout regressions.
- Operate the menu and stack disclosure through browser controls. Exercise slider keyboard keys, pointer drag, touch drag, and page scrolling across its area where supported; identify any unsupported physical-device coverage explicitly.
- No live submissions, deployment, or external sends.
