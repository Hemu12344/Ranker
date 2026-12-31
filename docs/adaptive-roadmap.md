# Growbhaya engineering plan

Audit snapshot · 31 December 2026 IST · Approved direction from the 14-page Adaptive Product & Development Blueprint. Estimates below are engineering days including automated tests and review for one engineer familiar with this code. Provider onboarding, merchant recruitment, external reviews and observation windows add calendar time. Pilot thresholds are proposed decisions, never measured results.

See [Phase 2 verification and rollback](phase-2-verification.md) for subsequent fixes and remaining blockers. The [first Simple Mode increment](simple-pilot.md) is isolated behind a workspace flag.

See the [remaining delivery plan and competitor comparison](launch-plan.md) for revised estimates and operating gates.

See the [30-day store, verification tests and release gates](trial-store.md) for the current Simple Mode increment.

## Release evidence before this batch

- [main at 05076e7](https://github.com/Hemu12344/growbhaya/commit/05076e79c8eec02e3a9d967cbf03705ac2ef2447) includes the public site and appearance fixes (#31–32). GitHub check runs show checks and both runtime audits passed. Branch protection was inaccessible (403). AWS Amplify and Render are the two production services. Vercel status is ancillary.
- [PR #30](https://github.com/Hemu12344/growbhaya/pull/30) was the only open PR. Head 8817224, original base d528d5e, 7 head commits and 4 newer main commits. No submitted reviews or review threads. CI [checks](https://github.com/Hemu12344/growbhaya/actions/runs/52767891088), [launch fixtures](https://github.com/Hemu12344/growbhaya/actions/runs/52767891254) and [production audit](https://github.com/Hemu12344/growbhaya/actions/runs/52767891144) passed on the head. Amplify displayed an in-progress check and a separate ready comment. The [preview](https://pr-30-cjpf--growbhaya-b9nwrd.amplify.app) returned 200 with index-CdR40Xx3.js. The current merge ref 2111ce0 had no check runs. No assumption of approval.
- The [public Amplify build](https://growbhaya-b9nwrd.amplify.app/) linked by the preview host naming scheme serves index-BvhBJizX.js and index-BxkrHBFZ.css. The downloaded entry JavaScript matched a clean 05076e7 build byte-for-byte. A 390 px read-only Chromium walkthrough rendered /, /demo, /login and /pricing (200). The sample tour is visible. Pricing showed unavailable. Browser CORS blocked GET /api/site and OPTIONS /api/auth/login lacked the allow-origin header for this exact host. No live registration/login submitted. The two hardcoded aliases growbhaya.amplify.app and ranker.amplify.app returned 404. The internal Amplify job ID was unavailable.
- The owner confirmed [www.growbhaya.com](https://www.growbhaya.com) and [growbhaya.com](https://growbhaya.com). Both serve the same Amplify entry over HTTPS. [Registry RDAP](https://rdap.verisign.com/com/v1/domain/GROWBHAYA.COM) lists Hostinger. Authoritative nameservers are AWS Route 53 and www resolves to the Amplify host. Render allows the www browser origin for public plans and login preflight. The bare domain lacks both allow-origin responses. Use www for public links. Fix the exact API origin list, preserve both hosts and existing sessions, and leave authoritative DNS and mail records intact.
- [Render API](https://ranker-ai-backend.onrender.com/api/health) service ranker-ai-backend, auto-deploy from main server/, live dep-dcqglpvf3r2c73cdaetg at d528d5e (#29). No server diff from there to 05076e7. Health, /live and /ready returned 200, connected per driver. This says nothing about backup currency, index parity, payments or providers. No production data or secrets inspected.
- Client and server are the deployable roots. AI/, AI.zip and root text snapshots are historical copies. Local integration uses main plus PR #30 (tree 755565b). Retest this combination. No remote merge, branch modification or release implied.

<details>
<summary>All 34 remote branch tips at audit time</summary>

Ahead/behind counts are by ancestry relative to 05076e7. Several earlier branches have closed PRs and divergent commit histories. Review diffs before reusing any of them. Only the open commerce pilot is integrated here.

| Branch | Tip | Ahead | Behind |
|---|---|---:|---:|
| feature/adaptive-business-experience | b0c0a7e | 0 | 110 |
| feature/auth-error-experience | d196564 | 0 | 7 |
| feature/commerce-experience-v3 | d9301da | 2 | 106 |
| feature/commerce-owner-navigation | a67ab70 | 3 | 57 |
| feature/commerce-pilot | 8817224 | 7 | 4 |
| feature/commerce-pricing-inventory | 3638395 | 0 | 71 |
| feature/commerce-returns-v1 | 5d5e46f | 0 | 58 |
| feature/commerce-v4-inventory-actions | d08b536 | 3 | 54 |
| feature/commerce-variants-v1 | 28be6fe | 0 | 87 |
| feature/customer-account-foundation | ba2a14f | 1 | 52 |
| feature/grovaya-account-security | cb9cd6b | 0 | 194 |
| feature/grovaya-billing-v2 | e7153f2 | 0 | 214 |
| feature/grovaya-daily-growth-advisor | afb863a | 0 | 204 |
| feature/grovaya-growth-phase-3 | 0670c68 | 0 | 200 |
| feature/grovaya-launch-experience | 9e31499 | 0 | 196 |
| feature/grovaya-monitoring-phase-2 | f454e7a | 0 | 202 |
| feature/growbhaya-whatsapp-embedded-signup | 9205b30 | 0 | 161 |
| feature/growbhaya-whatsapp-pilot | 7b257a7 | 0 | 175 |
| feature/launch-readiness-mobile-builder | a465777 | 0 | 98 |
| feature/merchant-daily-workflows | b828ed6 | 0 | 27 |
| feature/premium-experience-v2 | cbcd940 | 2 | 107 |
| feature/prepaid-checkout-recovery | 311c410 | 0 | 5 |
| feature/production-hardening-v1 | f83cbc5 | 3 | 105 |
| feature/public-website | f65bbd5 | 0 | 3 |
| feature/stock-ledger-export | a9ba630 | 0 | 44 |
| feature/store-buyer-accounts | 4737d48 | 0 | 34 |
| feature/store-loyalty-dispatch | 66ed420 | 0 | 9 |
| fix/growbhaya-responsive-header | 8c363f6 | 0 | 177 |
| fix/mobile-appearance | 44b6b97 | 0 | 1 |
| fix/mobile-workspace-layout | 586f21d | 0 | 21 |
| fix/website-publish-validation | 318da27 | 0 | 108 |
| grovaya/experience-upgrade | def7f31 | 0 | 179 |
| grovaya/mobile-login-ci | 75030db | 1 | 210 |
| main | 05076e7 | 0 | 0 |

</details>

## Shared platform inventory

| Area and code evidence | Implemented on main | Gaps and dependencies |
|---|---|---|
| Identity and tenancy · server/src/models/{user,workspace,Workspaceinvitation,Mfa}.js, middleware/requireAuth.js, routes/accountLinks.js | Email, Google, email verification, recovery, MFA, token version, active membership, roles, workspace switching | Client demands a workspace name even though server supplies one. Multiple CLIENT_URL entries break link generation. Verify mail, Google origins, expired sessions, revocation and invite links on staging. |
| Experience and profile · routes/experience.js, models/Business.js, client/src/src/pages/Onboarding.jsx | Unique user/workspace preference with English, Hindi and Hinglish codes and Simple/Advanced, business type and goal. One reusable business with name, category and city required. Setup suggestions and manual entry exist. | Size drives mode. Missing Growth mode, per-user saved setup progress, fact provenance, URL confirmation, comprehensive localization, voice/photo drafts and safe resume. Local pending flag is browser-wide. #30 adds contact fields, Places suggestions and a mandatory registration gate that also blocks legacy editors. |
| Site and commerce · routes/presence.js, services/store*.js, models/Store{Product,Order,PaymentConnection}.js | Private drafts, preview, publish/hide, handles, QR, bookings, variants, stock ledger, CSV, cart, quotes, coupons, verified buyers, tracking, feedback, returns and merchant checkout controls | #30 adds COD, pickup cash, zones, windows, remittance, partial returns, exchanges, points and tax drafts. Need owner-controlled activation, separate tax evidence and pilot rollback. Missing managed launch, domain offers/orders, DNS/TLS, tenant-bound rendering, automated handover and offboarding. |
| Subscription · models/BillingOrder.js, config/entitlements.js, controllers/billing.controller.js | Trial and legacy allowances, prepaid monthly/yearly, retry/switch, scoped unique open order, signed callback, provider reconciliation. Store gateway and subscription credentials are separate. | Prove duplicate, delayed, mismatched and refunded event handling plus retry under concurrency. External sandbox acceptance pending. A managed bundle must have independent entitlements. Review refund policy for that offer. |
| Discovery · models/{WebsiteCrawl,CrawledPage,SEOAudit,Scan,Prompt,evidence,recommendation,competitor,report}.js | Crawl/verification, SEO audit, GEO prompts and provider evidence, recommendations, comparison and reporting | Missing unified URL-first flow, confirmed provenance, versioned fixes with recheck/undo, supported CMS writes and frozen cross-location benchmarks. Verify connectors individually. |
| Growth and agency · routes/{leads,campaigns,monitoring,whatsapp}.js, models/Growth*.js | CRM, campaigns, feedback, growth brief, advisor, monitoring, team and reports | Need consent-aware follow-through, measured lead attribution, portfolio and client-specific grants/exports. Do not assume live WhatsApp delivery, external OAuth or agency isolation from module presence. |
| Platform owner · client/src/Owner.jsx, server/src/routes/control.js, middleware/requirePlatformRole.js | Separate /owner for super_admin, aggregate reporting, account and workspace controls, orders, revisioned site changes and audit history | Need domain and integration settings in one view, quick pause controls, per-provider spend and failure alerts. Never derive platform access from workspace ownership or an email in the browser. |
| Cost and safety · models/{UsageEvent,GrowthMonitorUsage,PlatformAudit}.js, services/{usage.services,setupAI}.js | Transactional scan reservation/release, quotas, workspace-keyed setup cache and in-process limit, platform audit | Process-local limits reset on restart and do not cover all providers. Missing shared monetary reservation, durable task approvals, cancellation, cost settlement, per-action evidence and rollback. |

## Dashboard boundaries

| Person | First view and primary action | Release dependency |
|---|---|---|
| Local owner · Simple | One assistant with Hindi, Hinglish and English. Offer a tap, voice note or photo. Review one draft, confirm the exact change, then show the result. Today, Orders, Catalogue and Customers remain usable without AI. | P1 and P2 |
| Existing website owner · Growth | Website URL and verified baseline first. A separate dashboard links the next three fixes to SEO, GEO, AI evidence and qualified leads. | P3 |
| Agency or chain · Advanced | Portfolio, location filters, team responsibilities, competitor comparisons and client reports. Each drill-down rechecks grants. | P5 |
| Growbhaya operator · /owner | Platform health, configuration, customer support, payments and logged interventions. Confirm any global change and reject stale revisions. | P0 for operations. Extend in P4 with spend by provider, queue errors, pause and audit history. |

**Local service parity.** The [Simple pilot](simple-pilot.md) shares the existing SEO, GEO, AI visibility and competitor services. Only the detailed dashboard needs a local customer's request and explicit Growbhaya approval. Existing plan limits still apply. Before releasing P2, verify on a published shop that both views show the same eligible evidence and that a revoked user keeps the same business, tools and history. Include this acceptance test in the P2 estimate. Schedule ongoing work only after budget and consent controls pass.

**Assisted local websites.** The [guided builder and proposed credits](simple-pilot.md) reuse existing site tiers. P2 acceptance now includes voice with a text fallback, a user-chosen layout per category, an editable preview, an explicit save, a distinct publish decision, an exhausted quota path, duplicate suppression and measured cost per completed site. Keep existing website owners on the URL-first Growth route when it ships. No global plan repricing in the pilot.

Use the smallest suitable authorized model for each tool. Begin with existing Gemini and OpenAI adapters. Add an adapter only for a measured gap in language, transcription, images or cost. Before activation, test redaction, a timeout, an invalid answer, a quota refusal and a manual path. A new provider requires its own budget and approval for any customer-data transfer. Never fan a request out to every model automatically. Credentials stay server-side.

## Delivery sequence

Keep a single backend and canonical Business ID. Retain old routes, membership and all purchased limits. Each row requires the earlier release gates, additive schema/index review, flag-off regression, two-workspace access tests, mobile walkthrough at 360/390 px plus tablet/desktop, lint, build, all tests, runtime audits, deployment IDs and a tested rollback. Track error rate, step abandonment and support time using non-sensitive events. Stop on any cross-tenant access, missing approval, duplicate charge or budget overrun.

| Batch | Dependency and estimate | Exit criteria | Principal risk and mitigation |
|---|---|---|---|
| P0 · Phase 2 stability | Current main + #30, 5–9 days | All required checks green on integrated SHA. Record both deployed revisions. Exact production origin reads pricing and passes auth preflight. Verify registration, email, MFA, recovery, workspace switch and unpaid retry. A buyer completes cart → pickup/delivery → return. Owner confirms, reconciles and refunds once. Viewer/other workspace cannot mutate. Verify mobile demo, backup/restore and signed sandbox callbacks. | Separate deploys, stale origins and stock/payment races. Stage API first, leave new intake off and retain handlers for outstanding orders. |
| P1 · Adaptive onboarding | P0 verified, 7–11 days | Email or Google, editable device-default Hindi/Hinglish/English. One intent with unsure → Simple. Save/resume across disconnect and reload, skip to preview. Simple asks name, area/PIN and offer. Growth asks one safe URL and confirms sourced facts. Advanced adds first property. Invalid/private URLs fail safely, manual fallback always works. One unaided user of each type completes setup. Switching mode preserves IDs, locale, plan, usage and permissions. | Existing two-value enum and required business fields. Deploy readers first, keep draft separate until confirmation, preserve explicit legacy mode. Never invent city or overwrite confirmed facts. |
| P2 · Simple | P1, 12–18 days | One assistant with tap fallback and Today, Orders, Catalogue, Customers. Text/photo/voice to five editable items, preview, approval, share QR and test order. No price or stock guesses. Service business can take enquiries. Existing seven-column import still works. Show one evidence-backed fix and honest empty states. Own shop plus three independent merchants finish unaided, target 5–10 minutes and ≥50% fewer inputs against measured baseline. | AI outage and accidental publication. Draft-only allowlisted tools, owner diff, confirm, log, undo and manual route. Preserve billing, security and help. |
| P2B · Managed local launch | P2 + P4 controls, 18–30 days | Mock verification/registrar and sandbox only. Itemized expiring server quote, free link or exact merchant-owned name, term, tax, renewals, portability and refund terms. Owner approves facts, price and preview. Verify signature, capture, currency, order and quote once. Recheck name/price before DNS, TLS, publish, host-isolated QA and handover. 20 concurrent jobs, retries, repricing, outage, transfer and refund tests with zero duplicate provisioning or charges. Separate authorized pilot requires three verified handovers, receipts, costs and compliance sign-off. | Provider eligibility, margins and sensitive ID. Stop on changed terms, reconcile before retry, human queue and agreed remedy. No raw Aadhaar. Separate service billing from merchant sales. |
| P3 · Growth | P1, P2 workflow and P4 controls, 12–18 days | Two existing-site owners get source-backed baseline within five minutes on supported test sites, three prioritized actions, approve one diff each, verify by recrawl and trace one consented lead each to Won/Lost/Booked. Distinguish observed citations, technical SEO and actual conversions. | Unsafe crawl, false attribution and unauthorized CMS writes. Restrict redirects and network destinations, validate scopes, default to export/manual instructions. |
| P4 · Shared reliability | Introduce minimum reservation before any new paid action from P1 onward. Complete before paid expansion, 8–14 days | Persist workspace/provider token and money caps before enqueue. Settle actual usage and release unused reservation once. Dedupe, bound retries, cancel queued work, recover interrupted jobs. 20 simultaneous users running scan + generation with no leakage, duplicate operations, overspend or unexplained failures. | Retry spend and unbounded queues. Use scoped cache keys, transactional ledger, provider kill switches and alerts. |
| P5 · Advanced | P3 + P4 and paid demand, 15–25 days | One agency adds three authorized businesses with separate locations and roles, schedules quota-bound scans, compares two frozen periods and approved competitors, assigns an approval and exports separate client reports. Negative tests for viewer, revoked access, wrong tenant, concurrency and rate limits all pass. | Client data leakage. Enforce property grants on queries, background jobs, caches, exports and downloads. No SLA or SSO promises without proof. |

Track signup → publication or verified fix, real orders and qualified leads, weekly repeat use, cost per task/customer, support minutes, contribution and renewal. Assess the first 20 merchants against 10 publishing, 7 active weekly, 5 paying, positive account contribution and 4 of the first 5 renewing. Track Growth and Advanced separately. Re-estimate after P0. No example pricing or launch date is a commitment.

## How to compare customer outcomes

Use the same merchant, task, device, language, permissions and time window for each comparison. Record a baseline on a supported version before a usability test. Report denominators and failures. No market leadership or ranking claims until measured.

| Journey | Primary comparison | Guardrail |
|---|---|---|
| Local shop vs website builders | Minutes and owner inputs from verified signup to accurate published page, price-confirmed catalogue and first test order | Count assistance, wrong facts, failed uploads and cost per successful shop. An automated fixture does not count as an independent owner. |
| Existing site vs SEO and GEO tools | Time to first verified fix, crawl evidence before and after, and leads attributed to that page | Recheck the same URL and separate technical findings from measured traffic and conversions. |
| AI visibility | Citation and mention rates on a frozen prompt set, with provider, date, locale and source URL | Include failures and uncertain responses. No credit for invented citations or generic recommendations. |
| Agency vs reporting products | Active minutes to deliver approved, reproducible, client-specific reports across three properties | No unauthorized client data, undisclosed estimates or duplicate provider spend. |

## Technology decisions

Keep the current account, workspace, billing and approval boundaries in the shared API. Use the existing MongoDB transactions for this pilot. Choose the next infrastructure by measured customer outcomes and cost. For public merchant sites, first compare static generation at publication and server rendering on crawlable HTML, freshness, rollback time and cost per visit. For recurring scans, test durable jobs against restart, duplicate delivery, cancellation and budget exhaustion before enabling schedules. Introduce separate reporting storage only if indexed queries miss the agreed latency and cost targets on a representative portfolio. Document data ownership, isolation, migration, observability and rollback for each change.

Before adjusting subscriptions, compare actual provider input and output tokens, paid searches, failed attempts, hosting, taxes, fees, onboarding and support at typical and maximum permitted use. Record the plan version and consumption in the workspace ledger and honor existing subscriptions. The pilot setup credits are operational caps. They are not a new tariff or an unlimited allowance.
