# Services Mobile Implementation Plan

> **For AI:** Execute task-by-task; preserve service content and navigation.

**Goal:** Improve Services readability and scrolling at 320×568, 375×667, and 425×812 without changing tablet or laptop layouts.

**Architecture:** Add below-640px rules to the existing stack CSS module. Use a route-scoped CSS module for the closing inquiry section. Keep the native static mobile list, existing diagram animations, links, CMS merge, and desktop stack behavior.

**Tech Stack:** Next.js 16, React 19, CSS Modules, existing Motion components.

## Baseline

At 320px the first panel is 676px tall, and its primary detail link ends 566px below the panel top (below the initial viewport after the 73px navbar). The same panel is 650px at 375px and 624px at 425px. No horizontal document overflow exists. Links already meet the 44px height minimum.

## Implementation

1. Modify `components/ui/sticky-services-stack.module.css` below 640px: compact panel padding, number scale, headline spacing, and diagram width; tighten summary/fit/deliverable spacing; separate alternate links clearly without hiding or truncating text. Keep 16px main copy and 44px links.
2. Create `app/(marketing)/services/services.module.css`, scoped below 640px, to tighten closing inquiry spacing and apply a fluid heading and full-width action. Import it into `app/(marketing)/services/page.tsx` and replace the fragment with the scoped wrapper.
3. Update `docs/CHANGELOG.md` with the mobile scope and preserved behavior.

## Acceptance and verification

- Inspect rendered screenshots at 320×568, 375×667, and 425×812 after fonts load.
- No horizontal document overflow, clipped visible text, diagram overflow, or interactive targets below 44px high.
- All five service panels, their guidance, deliverables, detail links, alternate links, and closing inquiry retained.
- Mobile list remains non-sticky, including with reduced motion.
- Check 360px, 390px, 639px, 640px, 768px, and 1024px boundaries.
- Follow a service detail link and an alternate service link through the actual page; verify inquiry destination without sending anything.
- Run focused ESLint on the route and stack, the existing stack test file if available, and the Impeccable detector on changed UI targets after implementation.
- No deployment, external sends, dependencies, or shared header changes.
