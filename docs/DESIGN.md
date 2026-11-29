# Precision Chroma v1.1

Precision Chroma is the visual system for Chromapages' marketing pages. Lead with readable type, a clear next step, and proof the studio has permission to publish. Use the shared tokens in [`app/globals.css`](../app/globals.css); the design-review HTML files are historical studies, not the current specification.

## Palette and surfaces

| Role                                              | Token                      | Value                 |
| ------------------------------------------------- | -------------------------- | --------------------- |
| Canvas                                            | `bg`, `surface`            | `#EFEFED`             |
| Paper                                             | `surface-lowest`           | `#FFFFFF`             |
| Process band                                      | `surface-container-low`    | `#F5F5F3`             |
| Process questions inset                           | `surface-container`        | `#EAEAE7`             |
| Indigo tint                                       | `indigo-wash`              | `#E5E6F0`             |
| Main text and dark anchor                         | `ink`, `on-surface`        | `#0F1115`             |
| Authority and light text links                    | `primary`                  | `#2C3892`             |
| Filled action / pressed                           | `accent`, `accent-pressed` | `#23698C` / `#1F5F80` |
| Light-surface focus / dark-surface link and focus | `focus`, `accent-bright`   | `#6673E8` / `#51B4D9` |
| Secondary text, light / dark                      | `muted`, `muted-dark`      | `#5F636C` / `#B4B7BD` |
| Structural dividers, light / dark                 | `outline`, `outline-dark`  | `#D9DADC` / `#353943` |
| Control boundary                                  | `control`                  | `var(--color-muted)`  |
| Validation states                                 | `error`, `success`         | `#B42318` / `#027A48` |

Use solid surfaces, restrained 1px dividers, and 8px control / 12px panel / 16px feature radii. No glass or decorative gradients outside the supplied component treatments. The MotionFlow homepage service cards use larger rounded surfaces and soft shadows to distinguish illustrative UI layers; their progress bar blends the shared Indigo and Teal. Use Ink for the closing inquiry and footer; pair status color with text. Prefer Teal for the primary action and Indigo or bright Teal for underlined secondary links on light or Ink surfaces, respectively.

## Typography and layout

- Montserrat variable (400–900) for headings and display; Inter variable (100–900) for body, navigation, and controls. Both Latin fonts are local, use `font-display: swap`, and have system fallbacks.
- Hero heading: `clamp(2.5rem, 4.25vw, 4rem)` with .98 line height and −.04em tracking. Section heading: `clamp(2rem, 3.4vw, 3rem)` with 1.02 line height. Balance headings; allow natural wraps.
- Body: 16px / 1.6. Intro: 18–20px / 1.55, up to 68ch. Preserve readable copy rather than shrinking text to fit.
- Header, homepage hero, page sections, work deck stage, and footer share a centered content width capped at 1328px. Horizontal gutters: 20px below 640px, 32px from 640–1279px, and 56px from 1280px upward; wider viewports add equal outer margins after the cap. Keep the privacy-policy reading column narrower. Use a 4/8/12-column grid at the base, 640px, and 1024px breakpoints, with 16/24px gaps and 32px gaps at 1440px; the 1280–1535px laptop refinement uses 28px gaps. Use shared `cp-section` and `cp-major` spacing.

## Component foundation

Use the owned [shadcn/ui New York components](https://ui.shadcn.com/r/styles/new-york-v4/input.json) in `components/ui`, configured by `components.json`. Input, Textarea, Label and Alert adapt that registry's native element composition and slot conventions to Precision Chroma. Label uses the scoped Radix primitive; Button and Alert use class-variance-authority. These are customized source components, not untouched registry copies.

Keep the existing semantic tokens rather than applying shadcn's default theme: Chroma `primary` means Indigo, `accent` means a Teal filled action, and `muted` means secondary text. The registry uses these names differently. When adding a component, inspect its generated source and adapt its classes; never overwrite `globals.css`, the existing Button, fonts or utilities with CLI defaults. Keep 48px form controls/buttons, wrapping labels, and existing focus outlines; do not add clipped titles, small-screen text reduction, or default shadows.

Contact uses these primitives without moving draft, validation, submission, retry or receipt ownership out of the inquiry workflow. Alert titles remain real headings. Validation summaries use a labeled group and recovery panels a labeled region; the existing status/focus owners announce outcomes without duplicate assertive alerts. Native field props and React 19 refs pass through the Input and Textarea components.

The existing Button remains the single action/link component, with its analytics and internal/external link behavior intact; its primary/secondary/tertiary variants now use shadcn's variant composition. Do not introduce a second Button or replace the native FAQ/navigation disclosures merely to adopt more components.

Badge adapts the [shadcn/ui React Aria implementation](https://ui.shadcn.com/docs/components/aria/badge): a native inline span, six variants, icon slots, and a render callback for custom elements. Keep the Chroma palette and readable dark admin status labels. Hero and section eyebrows, project classifications, inquiry step labels, comparison labels and campaign preview chips share this component; noninteractive badges do not gain a tab stop. Section labels use the secondary Indigo-wash variant, preserve heading levels, and wrap long copy rather than clipping it. This registry component needs no additional React Aria runtime package.

## Homepage bands

1. **Hero** — the Syntra-inspired layout pairs the headline, inquiry link, rotating Services label, and five standards with the interactive Chromapages delivery stack. The stack itself reveals the stages; without JavaScript they are listed below it. Ambient motion loops while the illustration is visible, pauses in hidden tabs, and respects reduced motion. Link to Work only when eligible projects are present.
2. **Services** — the MotionFlow-inspired three-card grid keeps the existing featured service names, summaries, outcomes, detail links, and full-catalog action. A website progress preview, focused-campaign panel, and update timeline are explicitly illustrative, not measured results. The split-line heading and card mockups animate once as the section enters view; reduced motion, forced colors, and JavaScript-off keep the finished state readable. The service index remains the full catalog.
3. **Compare** — immediately below Services, the Reveal2 slider shows the supplied grayscale/color street-photo pair as an illustrative comparison, not client proof or a measured improvement. The figure caption is a project title and summary, currently explicitly labeled placeholder content; keyboard instructions remain available to screen readers. Use shared Badge and brand tokens. A native range handles mouse, touch, arrow keys, Home and End; no automatic movement or motion effect is needed. Images are local, responsive and lazy-loaded. Without JavaScript, the midpoint remains visible with an explanatory note.
4. **Work** — only approved, explicitly classified projects. Omit the band when empty; the dedicated Work page still explains the empty state. Keep project text and its link visible with or without media. Render a responsive image only with valid media and useful alt text.
5. **Process** — four concrete stages on the low surface, with a stronger inset for key questions. No guarantees about scope, price, or schedule.
6. **Inquiry** — Ink anchor with a short preparation checklist and “Send an inquiry” to `/contact`. An inquiry does not book a call.

The comparison photo sources were supplied with Reveal2: [grayscale](https://cdn.21st.dev/assets/mirror/80/80b345ab0dcfea4a00aee2ec057b593b58393356da98f1c9dbfa88af4139f83e.jpg) and [color](https://cdn.21st.dev/assets/mirror/73/738507f9b55be524b973f5298ca2661bf7fa22eeab77c8b6280d7af07c66a082.jpg). Local WebP derivatives live in `public/images/comparison/`; these examples do not document a Chromapages project.

## Services catalog

The Services page uses a numbered, full-width stack in Ink, Indigo, and Teal. Each band pairs an existing service with a schematic preview and a direct detail link. On wide displays with motion enabled, the panels overlap as visitors scroll; the outgoing panel recedes and a progress rule tracks the stack. The same content stays in normal document flow on narrow or short screens, with reduced motion or forced colors, without JavaScript, and when keyboard focus enters the deck.

The five core services include a “Good fit if” line and a short diagram sequence that plays once as the illustration enters view. With reduced motion, forced colors, or JavaScript off, the diagrams show their finished state.

## Interaction and verification

Keep navigation native, including the mobile disclosure. Aim for 44px or taller controls, keep a visible keyboard focus ring, and let the skip link focus the main landmark without adding an extra Tab stop. Make all content and core links usable before hydration. Respect reduced motion; no reveal state should be required to read or engage. Check narrow mobile through wide desktop, text/background contrast, keyboard order, and both populated and empty Work. Never substitute testimonials, client logos, or results for approved proof.
