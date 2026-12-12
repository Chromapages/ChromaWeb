# ChromaPages | Editorial pilot

Private drafts for review. These pages have no public release date. Leave Sanity readiness unchanged. Before publication verify the evidence, rights, final byline and dates, attach only approved media, and check both directions of the links in preview. Use the Business Website Builds reference in each entry. The new links on Builds and Process are conditional on eligible content.

## Work draft

**Title** · How we reduced repeat downloads on the ChromaPages website  
**Proposed path** · /work/chromapages-mobile-downloads  
**Classification** · Owned-brand work (`owned-brand`). This is our own site.  
**Role** · Design and development of the ChromaPages marketing site  
**Search description** · A mobile performance review of our own website found two avoidable downloads. See what we changed and what still needs checking.

### The problem

A visitor opening our site on a phone might compare services, read about maintenance and then get in touch. Before they did any of that, the homepage was already requesting data for the page they had open. Scrolling to the footer could also mean downloading the same artwork a second time.

### What we measured

We recorded fresh visits to Home, Services, Website & App Care, Contact with Care selected, and How We Work. Each page ran three times before and three times after the change. We used a local production build at 390 × 844, double pixel density, a shared 1.6 Mbps connection and 120 milliseconds of added delay. The computer's processor ran at its normal speed.

### What we changed

We gave the header and footer one compact logo to share. We kept the higher-resolution artwork for screens that need it. We also stopped the header from loading the current page in the background. Links to other pages still work as before.

### What the comparison showed

On a homepage visit that reached the footer, the two logo requests transferred 97,922 bytes before the change. The shared version transferred 6,900 bytes. The redundant homepage request dropped from 11,225 bytes to zero. Across the five local page comparisons, median transfer fell by about 10% to 14%.

The change went live on December 11, 2026. We checked the published artwork and followed the route from Services into Contact. These figures describe a controlled local comparison. They cannot tell us how quickly a particular phone responded, how many people completed the form or whether search traffic changed.

### What we'd check next

A page can show its headline quickly and still feel slow while you scroll. Our next question is how much the animated background affects the time it takes to use the site. We need a repeatable comparison on real phones before drawing a conclusion.

[Explore Business Website Builds](/services/business-website-builds)

**Evidence for the editor** · December 11 mobile performance report, raw before and after samples, release c1c8005 and December 12 SEO audit. Verify dates and values against those records. Use technical proof, with local test conditions and attribution limitations visible. Proposed artwork is an original transfer comparison with alt text “Logo transfer fell from 97,922 to 6,900 bytes on a local homepage visit reaching the footer.” No artwork or approval is implied.

## Insights draft

**Title** · How to prepare for a website redesign without losing search traffic  
**Proposed path** · /insights/website-redesign-search-checklist  
**Proposed byline** · ChromaPages Studio, subject to editorial confirmation  
**Search description** · Map important URLs, decide what moves, and verify forms before launch. Use this checklist to catch lost service pages and broken inquiry paths.

### Start with a customer task

Pick a service that brings in the kind of work you want. Imagine a customer finding that page on their phone, comparing options and asking for a conversation. Save the page address, the question it answers and the next step. Repeat for the services and locations that matter most.

This gives the redesign a useful definition of success. An existing visitor should still be able to reach the answer they came for, even if you change the wording or layout.

### Make a list before you move anything

Collect addresses from your sitemap, navigation, Search Console, analytics and any campaigns or partner links you control. Include PDFs and pages that customers bookmark. Mark pages where traffic information is missing. A blank report can mean a gap in measurement.

Use one row per address. These are fictional examples.

| Current path | Visitor's task | Decision | Destination and check | Owner |
|---|---|---|---|---|
| /services/bookkeeping | Find monthly bookkeeping help | Keep | Same address opens and the contact link works | Service lead |
| /tax-help | Prepare for a tax consultation | Move | Redirect once to /services/tax-consultation and confirm the checklist is there | Developer |
| /events/old-open-day | Find a past event with no replacement | Retire | Return a genuine missing-page response and remove the old invitation | Editor |

Prefer keeping an address that already works. If the service moves, redirect the old address directly to its closest equivalent. A redirect to the homepage may leave visitors searching all over again. When there is no replacement, remove internal links and make the missing page useful.

### Decide what content travels with each page

Save the title, heading, key questions and examples that help someone decide. Give each page a reviewer who knows the service. Have them confirm that the new page describes current work, identifies important limits and sends people to the right contact option. Check permission to reuse quotes and images.

### Rehearse the inquiry

In a private preview, open an old link and follow it through to a new project inquiry. Use fictional details. Verify the intended service, confirm exactly one staff record and check what happens when someone retries after a poor connection. Make sure a support request stays separate. A confirmation screen by itself cannot prove that someone is watching the inbox.

If a call requires a reply from the team, say so. The customer should know whether they have booked a time or simply asked for one.

### Check the launch from the outside

Open the public site on a phone. Test the saved addresses, try the main action with a keyboard and check that the new pages can be crawled. Inspect the canonical address, which tells search engines which version you prefer. The sitemap should contain current public pages and leave out staging URLs, redirects and private areas.

Save a copy of the previous release and redirect map. Agree who can restore them if the highest-value paths fail.

### Compare like with like

Record the launch date. When reports have caught up, compare searches, landing pages, devices and countries across equivalent periods. Review branded searches separately. Check whether inquiries turned into suitable projects and actual appointments. If visits fall, look first for missing pages, blocked indexing and tracking changes. Redesigns can change rankings even with careful preparation.

[See how we plan and launch a business website](/services/business-website-builds)

## Sanity field changes for approval

| Record | Draft change |
|---|---|
| Accounting & Advisory | Set both actions through the shared CTA field to “Explore Business Website Builds” linking to /services/business-website-builds. Remove the recommendation for a discontinued audit. |
| Restaurant & QSR | Retain “Discuss your restaurant website”. Link to /contact?service=business-website-builds. |
| Business Website Builds | “Replacing a site? Bring a list of important pages and forms. Together we can identify which addresses need redirects, who will review the content and how to check that a request reaches your team.” |
| Website & App Care | “Tell us what needs fixing now and what needs regular attention. We’ll agree on the scope, access and review process before work begins.” Confirm supported platforms and exclusions separately. |
| Local AI Setup + Care | “Choose one staff question and an approved source for the answer. Check that staff can follow the citation and know when to ask a person instead.” |
| Process | “Identify who approves content, who checks the forms and who will own the website after launch.” |

The Terms page still lists older offers. Review that wording separately with the person responsible for commercial terms. No legal or service terms have been revised here.
