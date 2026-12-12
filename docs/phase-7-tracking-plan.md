# Phase 7 analytics tracking plan

GA4 is loaded directly with `gtag.js` only after explicit analytics consent. Event payloads must never contain form values, email addresses, names, query strings, or other user-entered data.

| Event | Trigger | Parameters | Status |
| --- | --- | --- | --- |
| `page_view` | Consented route view | `page_location`, `page_path` | Implemented |
| `cta_click` | Consented click on an explicitly marked primary CTA | `cta_location`, `destination` | Implemented |
| `offer_view` | Consented service-detail route view | `offer_slug` | Implemented |
| `case_study_view` | Consented case-study route view | `case_study_slug` | Implemented |
| `industry_view` | Consented industry-detail route view | `industry_slug` | Implemented |
| `insight_view` | Consented insight-detail route view | `insight_slug` | Implemented |
| `contact_view` | Visible Contact visit across all reasons, including the email fallback | Page context only | Mixed traffic |
| `project_fit_start` | First deliberate New project selection or meaningful edit of a preselected prospect form | Page context only | Once per consented attempt |
| `project_fit_complete` | Storage confirms a prospect receipt | Page context only | Once per consented attempt |
| `industry_vertical_explore_click` | Activate an industry Explore link with the keyboard or pointer | `vertical_id`, `position` | One click |
| `process_sequence_section_view` | First visible intersection of the delivery stages with the viewport in a visible tab while consented | `step_count` | Once per mounted visit |
| `process_sequence_cta_click` | Activate a sequence action when present | `step_count`, `cta_id` | One click |

The GA4 measurement ID is supplied through `NEXT_PUBLIC_GA_MEASUREMENT_ID`. When it is absent, consent controls remain available but no analytics script is requested.

## Reporting change · 11 December 2026 · local proposal

Record the actual release timestamp as the reporting boundary before comparing periods. Earlier `project_fit_view` counted all Contact visits. Keep its history in the mixed-traffic series. For the industry link, retain only `industry_vertical_explore_click` and exclude its old alias `industry_vertical_card_click` from totals. Historical Process mount events cannot measure exposure. The active Process explorer now uses the same visibility check as earlier sequence layouts. Browsers without an intersection observer contribute no section views.

Prospect starts exclude prefill and focus alone. Client and question submissions never contribute a completion. Pending, failed and uncertain saves produce no completion. A confirmed retry counts once in the same mounted attempt. The form does not persist its tracking flags across reloads, send receipts or attempt keys to analytics, or replay pre-consent actions. Reconciled unique attempts are unavailable across reloads or consent changes. Report starts and confirmations as event totals unless a comparable deduplicated cohort can be established. Never divide staff records by consented starts.

## Acceptance evidence to collect in an isolated preview

1. Inspect network payloads and the receiving dashboard separately. Check that page URLs omit the query and fragment, referrers contain only an origin, and no form values or private routes appear. Verify provider settings for automatic form and history events.
2. Exercise undecided, rejected, analytics-only, analytics with ads, then withdrawn consent. Verify the two providers independently. Check revocation in another tab. No form or navigation action depends on acceptance.
3. For each Contact reason record the mixed view. Reproduce a prospect error, lost response and same-attempt retry. Expect one start and one confirmed completion. Check support and question independently with zero prospect events.
4. Activate Explore by keyboard and pointer in separate visits. Expect one event per activation. Keep Process below the fold, switch tabs, then move to the stages by keyboard. Expect no earlier exposure and only one after repeated scrolling.
5. Record the revision, environment, timestamp and redacted counts. Dashboard delivery is pending until observed. If evidence diverges, pause interpretation and restore the previous reporting definition with a dated break. Keep intake available.
