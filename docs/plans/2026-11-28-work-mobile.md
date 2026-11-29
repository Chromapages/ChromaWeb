# Work Mobile Implementation Plan

> **For AI:** Execute task-by-task, preserving reference attribution, CMS proof rules, and deck behavior.

**Goal:** Optimize `/work` at `320×568`, `375×667`, and `425×812` across both empty-CMS reference previews and populated case-study states without altering `≥640px` layouts.

**Architecture:** Add `@media (width < 40rem)` rules to `components/ui/work-project-deck.module.css` for static mobile project cards, and add a route-scoped `app/(marketing)/work/work.module.css` for section rhythm, populated headings/project rows, and the closing inquiry CTA. Keep `WorkProjectDeck`'s `(min-width: 48rem)` scroll-deck gate, link labels, and proof classification rules untouched.

**Tech Stack:** Next.js 16 App Router, React 19, CSS Modules, Tailwind v4 utilities, Motion.

---

## 1. Baseline Findings

- **`320×568`:** Sticky header ends at `y=73` (`495px` visible height). Card 1 spans `y=106..347` (`241px`), `32px` gap pushes Card 2 to `y=379..621`, slicing Card 2's title, domain caption, and `44×44px` action circle across the bottom fold (`568px`).
- **Card geometry & hierarchy (`320px`–`425px`):** `.art img` inherits all-corner `16px` rounding above a flat-topped `.badge` strip, leaving curved corner gaps over the label bar. Project titles (`clamp(.875rem, 1.5vw, 1.125rem)`) compute to `14px` on mobile—barely differentiated from the `13px` caption.
- **Section & populated-state rhythm:** Closing `CtaBlock` uses `56px` vertical padding, `32px` unwrapped heading, and non-full-width CTA spacing; populated `SectionHeading` and `More projects` / `ProjectCard` lists inherit wide `32–48px` vertical gaps on small screens.

## 2. Implementation Steps

1. **`components/ui/work-project-deck.module.css` (`@media (width < 40rem)`):**
   - Tighten `.deck` top margin (`0.625rem`) and `.stage` card gap (`1.125rem`) so two complete project cards fit within `320×568` and `375×667`, with a third-card preview at `425×812`.
   - Square the bottom corners of `.art img, .mediaStatus` (`var(--radius-structural) var(--radius-structural) 0 0`) and lighten `.art` shadow (`0 20px 36px -28px rgb(15 17 21 / .55)`).
   - Compact `.badge` padding (`0.5rem 0.625rem 0.5rem 0.875rem`) and gap (`0.625rem`), raise `.badge strong` to `1rem` (`16px` / `1.25`), and preserve `min-height: 44px` plus the `44×44px` `.arrow` indicator.
2. **`app/(marketing)/work/work.module.css` + `app/(marketing)/work/page.tsx`:**
   - Scope `@media (width < 40rem)` rules under `.page` for `40px` section/CTA spacing, balanced `clamp(1.75rem, 7.5vw, 2rem)` section headings, breathing room above populated `SectionHeading` and `ProjectCard` lists, `16px` CTA intro spacing, and a full-width `48px`-minimum inquiry button.
3. **`tests/conversion.test.cjs` & `docs/CHANGELOG.md`:**
   - Register CSS module stubs in `tests/conversion.test.cjs` for route-level `loadTs` calls (`./work.module.css`, plus session-added `./services.module.css` and `./home.module.css`).
   - Record the `<640px` Work refinement in `docs/CHANGELOG.md`.

## 3. Verification

- Run `npx eslint 'app/(marketing)/work/page.tsx' components/ui/work-project-deck.tsx --max-warnings=0`.
- Run Impeccable mechanical detector on `app/(marketing)/work/page.tsx`, `app/(marketing)/work/work.module.css`, and `components/ui/work-project-deck.module.css`.
- Run `node --test tests/conversion.test.cjs` to verify both empty-CMS reference-deck and populated client/internal case-study states.
- Verify live `/work` in Orca browser at `320×568`, `375×667`, and `425×812`, plus `360`, `390`, `639`, `640`, `768`, and `1024` boundary widths, reduced motion, menu/escape, and inquiry navigation (`>=44px` targets, zero horizontal overflow, zero console errors).
