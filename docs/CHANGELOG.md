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

- Added the supplied Syntra hero in `components/ui/syntra-hero.tsx` and an isolated, no-index `/syntra-demo` preview with working in-page navigation, illustrative-metric labels, keyboard/touch exploration, reduced-motion support, and self-hosted Onest fonts. The existing homepage is unchanged.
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
