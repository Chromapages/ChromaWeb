# Changelog

All notable changes to the Chromapages marketing website project should be documented in this file.

The format below follows a simple release-based structure. Dates and versions should be updated as the project evolves.

---

## [0.1.0] - 2026-04-03

### Added

- initial project documentation set
- `README.md`
- `brief.md`
- `scope.md`
- `user-personas.md`
- `sitemap.md`
- `user-flows.md`
- `wireframes.md`
- `tech-stack.md`
- `api-spec.md`
- `data-models.md`
- `content-strategy.md`
- `seo-strategy.md`
- `accessibility.md`
- `analytics.md`
- `deployment.md`
- initial PRD for the Chromapages marketing website

### Notes

- project documentation established as the operating foundation for the website build
- design-direction intentionally separated into dedicated design documentation
- initial scope focused on a marketing site, not a SaaS platform or custom internal system

---

## [Unreleased]

### Added

- Added the supplied Syntra hero in `components/ui/syntra-hero.tsx` and an isolated, no-index `/syntra-demo` preview with working in-page navigation, illustrative-metric labels, keyboard/touch exploration, reduced-motion support, and self-hosted Onest fonts. The existing homepage is unchanged.
- Contact and confirmed inquiry receipts now offer a direct link to book a call.
- Local-only intake preview atomically queues two notification intents and captures email bodies with independent retries. The internal recipient and acknowledgment Reply-To are `support@chromapages.com`. No live mail transport is configured.
- Added local operator commands for separately approved one-time Hostinger Mail API checks of internal and prospect notifications; normal preview stays capture-only.
- Added optional session-scoped delivery of newly saved localhost Contact notifications to a single approved test inbox and the support mailbox. Existing inquiries stay capture-only.
- Added preview-only Calendly tracking on saved receipts and acknowledgments, signed booking events, and a separate portal booking status. No booking nudges are sent.
- Added authenticated preview notification evidence and a Needs attention filter for delivery and booking exceptions, without a resend control.

### Fixed

- Contact states the General question minimum length, wraps the Privacy policy link within its sentence on narrow screens, and directs keyboard focus to recovery after a failed inquiry attempt.
- The inquiry form labels the Privacy policy link as opening in a new tab, so reading it no longer clears a draft.
- Contact shows the first inquiry field and optional booking link in the initial mobile view.
- Services shows the first category in the initial mobile view and describes who each category is for without implying published prices.

### Release tooling

- Standardized the Next.js app and intake Worker tooling on Node.js 24.x LTS.
- Added `npm run check` for route types, TypeScript, app and Worker lint, both test suites, and the build.

### Planned

- content refinements based on final homepage and service messaging
- updates to analytics event plan after real form and booking flow implementation
- deployment notes updated once final host/domain configuration is confirmed
- data model refinements if CMS choice is finalized
- API spec adjustments if form handling strategy changes

### Notes

- keep this section current as work is in progress before the next tagged release
- Updated `/syntra-demo` with the production Chromapages lockup and an isometric register mark, canonical site navigation, a distinct inquiry hover label, and illustrated standards. The homepage is unchanged.
- Removed the demo’s receipt note, used the site’s Inter body font for the intro, and tightened the standards list spacing.
- Matched the demo navbar wordmark to the homepage header; the isometric stack keeps its register mark.
- Applied the site’s Inter body font to the demo’s standards and navigation links.
- Used the site’s Montserrat heading font on both faces of the demo navbar inquiry label.
- Enlarged the demo navbar wordmark without changing the homepage header.
- Made the demo’s “Explore services” hover label cycle through the five services while keeping the original destination.
- Adopted the Syntra navbar across marketing pages and the animated hero on Home. The no-index demo uses the same components; the stack describes Chromapages delivery stages without third-party logos.
- Removed the standalone stage disclosure and pause button from Home. The stack still expands, with a static stage list when JavaScript is off.
- Kept the Home illustration’s ambient motion looping while visible, without an idle timeout.
- Trimmed the bottom spacing of the homepage hero.
- Added a screenshot-led, scroll-stacking project deck to Work for approved client projects. Non-deck case studies remain listed, and the reference examples stay in the no-index Work deck preview.
- Work now shows clearly labelled reference sites until the first approved client case study is available.
- Removed the Work deck intro and list toggle and reduced its top spacing. Project cards retain their reference labels, and the deck switches to the list automatically for keyboard navigation.
- Removed the Work hero so the page opens directly on the projects.
- Redesigned the Services catalog as a scroll-linked stack with numbered panels and service diagrams. The five canonical service links remain available when CMS data is partial.
- Removed the Services intro so the page opens directly on the numbered panels.
- Added a short, service-specific diagram animation and a “Good fit if” line to each of the five core Services panels.
- Added three example deliverables and a related-service link to each core Services panel.
- Tightened the 1024–1279px navbar: 80px height, smaller inquiry action, and narrower gutters and link spacing while preserving 44px targets.
- Refined the homepage hero at 1024–1279px with navbar-aligned gutters, balanced columns, tighter type and spacing, compact actions, and a five-column standards row for laptop viewports.
- Adapted Services panels at 1024–1279px with a compact number/label rail, wider copy, side-by-side diagrams, and navbar-aligned gutters; mobile, wide desktop, and static accessibility fallbacks retain their existing behavior.
- Refined the Work deck at 1024–1279px with navbar-aligned gutters, less space above previews, viewport-height-aware cards, and a separate project-label strip that leaves screenshots unobscured.
- Clear Work deck transforms and blur when switching to the static list for narrower screens, reduced motion, or keyboard navigation.
- Tightened the Process page at 1024–1279px with navbar-aligned gutters, reduced section spacing, and a wider question list while preserving copy, type readability, and other viewport layouts.
- Tightened Pricing at 1024–1279px with navbar-aligned gutters, compact section spacing, and a two-column FAQ while preserving inquiry links, native disclosures, and other viewport layouts.
- Tightened About at 1024–1279px with navbar-aligned gutters, compact section spacing, balanced studio headings, and wider standards descriptions while preserving content and other viewport layouts.
- Refined Contact at 1024–1279px with navbar-aligned gutters, compact panel and form spacing, and balanced headings while preserving input sizes, validation, inquiry states, and booking links.
- Refined the remaining homepage bands at 1024–1279px with navbar-aligned gutters, compact service previews, tighter comparison and inquiry spacing, and a full-width three-column Process question row while preserving copy, links, and interactive controls.
- Adapted the homepage below 640px with fluid mobile headings, earlier full-width inquiry actions, a compact standards grid and hero illustration, and tighter service, comparison, Process, and inquiry spacing; retained copy, controls, and tablet/laptop layouts.
- Refined Services below 640px with compact panel numbering, diagrams and spacing, balanced mobile headings, and a full-width closing inquiry action while preserving all service guidance, links, and static mobile scrolling.
- Refined Work below 640px with flush card image corners, stepped 16px project titles, compact card and section spacing that keeps two cards visible at 320×568, and a full-width closing inquiry action while preserving reference labels, case-study states, and desktop deck motion.
- Refined Process below 640px with balanced mobile headings, full-width hero and inquiry actions that fit within 320×568, collapsed duplicate section spacing around the divider, and tighter question rows while preserving copy and tablet/laptop layouts.
- Optimized all pages for large-screen laptops (1280–1535px, including 1440×900) with an 80px navbar, 56px navbar-aligned container gutters, compact section and heading rhythm, viewport-fit homepage bands, side-by-side Services diagrams, unobscured Work deck labels, two-column Pricing FAQs, fold-visible About studio/founder copy, and single-screen Contact and secondary routes while preserving mobile, 1024×768, and wide-desktop layouts.

---

## Versioning Guidance

### Suggested Format

Use semantic-style versioning for documentation and project milestones where useful:

- `0.x.x` for early pre-launch iterations
- `1.0.0` for the first full launch-ready release
- increment minor versions for meaningful documentation/build changes
- increment patch versions for small fixes and clarifications

### Example

- `0.1.0` — initial docs baseline
- `0.2.0` — content and structure revisions
- `0.3.0` — technical and launch-readiness updates
- `1.0.0` — first production launch

---

## Change Log Rules

When adding entries:

- use the release date
- keep items specific
- group by Added / Changed / Fixed / Removed when relevant
- note structural or strategic changes, not just tiny wording edits unless they matter
