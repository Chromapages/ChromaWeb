# Process Mobile Implementation Plan

> **For AI:** Execute task-by-task, keeping all copy, 7 pre-project questions, links, and `≥640px` layouts intact.

**Goal:** Optimize `/process` for `320×568`, `375×667`, and `425×812` so both hero actions fit in the initial viewport on the smallest phone and the 7-question section reads cleanly without excess vertical gaps.

**Architecture:** Extend the existing route-scoped `app/(marketing)/process/process.module.css` with a `@media (width < 40rem)` block. No JSX or shared-component changes are required because `app/(marketing)/process/page.tsx` already wraps the route in `styles.page`.

**Tech Stack:** Next.js 16 App Router, React 19, CSS Modules, Tailwind v4 utilities.

---

## 1. Baseline Findings

- **`320×568` fold clipping:** Hero uses `56px` top/bottom padding, a 4-line `40px` `h1` (`y=163..320`), and a 6-line `18px` intro. `"Send an inquiry"` (`y=543..591`) is sliced across the `568px` fold, and `"View pricing"` wraps onto a second row (`y=603..651`) completely below the fold.
- **Excess inter-section air (`320px`–`425px`):** Hero `padding-bottom: 56px` stacks with `#process` `padding-top: 56px` and `.cp-grid` `pt-8` (`32px`), producing `144px` of empty vertical space around a single `1px` divider.
- **Question list & closing CTA density:** The 7 question items use `40px` total vertical padding (`py-5`) with unwrapped `32px` section headings and `56px` closing CTA section padding.

## 2. Implementation Steps

1. **`app/(marketing)/process/process.module.css` (`@media (width < 40rem)`):**
   - **Hero:** set `padding-block: 24px 32px`, scale `#hero-title` to `clamp(2rem, 8.75vw, 2.375rem)` (`line-height: 1.04`, `text-wrap: balance`), tighten intro to `margin-top: 16px; font-size: 16px`, and stack both hero action buttons full-width (`width: 100%; min-height: 48px; gap: 8px`) so both CTAs sit comfortably inside `320×568`.
   - **Questions (`#process`):** collapse redundant top section padding (`padding-block: 0 40px`) while keeping `.cp-grid`'s `border-t` with `padding-top: 28px` and `row-gap: 20px`; tighten `li` spacing to `row-gap: 6px; padding-block: 16px` (`first-child` `padding-top: 0`).
   - **Headings & Closing CTA:** apply `clamp(1.75rem, 7.5vw, 2rem)` and `text-wrap: balance` to `#process-title` and `#cta-title`; set `40px` dark section padding, `16px` intro spacing/size, and a full-width `48px`-minimum inquiry button.
2. **`docs/CHANGELOG.md`:**
   - Record the `<640px` Process refinement and preserved behavior.

## 3. Verification

- Run `npx eslint 'app/(marketing)/process/page.tsx' components/sections/process-steps.tsx --max-warnings=0`.
- Run Impeccable mechanical detector on `app/(marketing)/process/page.tsx` and `app/(marketing)/process/process.module.css`.
- Run targeted Sanity/static fallback check in `tests/conversion.test.cjs` (`--test-name-pattern="static fallbacks"`).
- Verify live `/process` in Orca browser at `320×568`, `375×667`, and `425×812` (screenshots + computed positions, zero horizontal/text overflow, both hero CTAs visible at `320×568`, all 7 questions intact, `>=44px` targets), plus `360`, `390`, `639`, `640`, `768`, `1024`, and `1440` boundaries, reduced motion, and navigation to `/pricing` and `/contact`.
