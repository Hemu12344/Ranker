# Growbhaya launch plan

**Current candidate** · [Commercial pilot, evidence, dependencies and remaining release gates](commercial-pilot.md). Earlier estimates below are historical.

31 December 2026 IST · [Candidate PR #33](https://github.com/Hemu12344/growbhaya/pull/33) · [Initial audit and estimates](adaptive-roadmap.md) · [Phase 2 verification](phase-2-verification.md) · [Pilot operating guide](simple-pilot.md).

## One shop, one next step

The first product test is a shopkeeper in Mathura with a printed list and no website. Can they go from the name of a shop to a real enquiry, know exactly what is public and stop the page without help? A shopkeeper should not have to understand an impression, citation or canonical tag to do this.

1. **Local**. Speak or type the shop name, town and offer. Pick a style, photograph a printed list, check names, preview and approve a private draft. At the second decision, inspect the actual saved page and URL before publication. The launch screen shows the link and QR. A new enquiry takes priority over promotion. Keep SEO, GEO and approved competitor evidence in Reach. The merchant still owns every publication decision.
2. **Growth**. Bring an existing URL, verify extracted facts and choose one of three recommended changes. Show the affected page, source, proposed change and expected outcome. Record a lead separately from traffic. Only attribute a change after a dated recheck. The dedicated URL-first experience is planned.
3. **Advanced**. Start with businesses and locations needing attention. Filter by assigned client, location, role and time range. Review competitor evidence, assign fixes and approve a client report. Existing portfolio tools are the base, with new multi-location workflows planned. For newly guided local merchants the detailed view requires their request and a Growbhaya owner decision.
4. **Growbhaya owner**. Use the existing platform owner console for operations, customers, payments and access. Extend it with provider spend, expiring jobs, failed launches and safe interventions. A platform approval changes access only. It cannot silently publish someone else's shop.

## What the merchant gets in this increment

- One recommended action chosen from outstanding returns, eligible pending orders, new customer records, unfinished website or reach. Read only the same latest 100 orders and 500 leads as the existing tools. No sensitive record content in the recommendation response. The links open existing tools. The paid scan tools do not run just because someone opens the dashboard.
- From home, open the catalogue with one tap. A photo of a printed list, an editable speech transcript or typed text produces up to five new **names** per draft, capped at 20 per page. Existing inventory and prices stay separate. Numbered names, price lines and unusual formatting may need the manual editor. The merchant can correct, remove or undo before saving.
- The first photo triggers a same-origin reader and Hindi and English data files, about 7.3 MB uncompressed over the asset URLs. Recognition runs in a disposable browser worker with a 45-second deadline. The JPEG or PNG must be at most 6 MiB and 13.5 megapixels. No raw photo, audio, transcript history or personal documents go into the OCR service. Browser voice may use the browser provider after consent. Never ask for identity documents. Clear printed lists are the supported case. Real phone and handwriting accuracy remain unmeasured.
- Optional category artwork, catalogue links and enquiry prompts for eight paid merchant categories. Real photos and custom action text have priority. Nine choices are design and palette combinations. These are constrained templates, not nine newly generated websites.
- Local publishing needs an authenticated owner, explicit approval and the exact saved profile and revision. Competing writes, modified content and missing approval fail. A transaction records the actor, shop, approved revision and resulting version. The next test restores privacy via unpublish. Revision checks do not provide full historical content recovery. No silently scheduled posting, purchasing, collection, deployment or follow-up.

## Release order and remaining effort

These are **remaining** engineering-day estimates for a single experienced engineer after this candidate. They replace the initial planning estimate for forecasting only. Work proceeds in order. External provider approvals, deployment access, participant availability, review and observation add calendar time. A one-day sprint does not imply a production release.

| Order | Dependency | Engineering days | Exit evidence and stopping condition |
|---|---|---:|---|
| 1. Close Phase 2 | AWS account diagnostics, isolated Render API and disposable DB | 2–4 | Inventory both Amplify deployment attempts and branch ownership. Confirm required checks at one SHA, both approved domains and preview preflight, OTP, MFA, workspace denial, buyer order, refund, signed sandbox replay, restore and rollback. No release on a stuck required check. |
| 2. Finish adaptive entry | 1 | 3–6 | Three first-time participants choose the right route without help, correct facts, recover a lost connection and keep the same plan, workspace, language and roles. Reject private-network URLs. Separate personal and workspace data on shared phones. |
| 3. Simple merchant pilot | 2 | 6–10 | Test grocery, salon and service merchants on their own phones. Each reaches an accurate page and a test order or enquiry in ≤10 minutes unaided. Compare with old setup and target half as many required inputs. Verify photo correction, sensitive-input fallback, undo, stale draft rejection, QR, catalogue import, credits, declined approval and unpublish. |
| 4. Cost controls and owner operations | 3, before any new billable automation | 8–14 | Reserve rupees and tokens before a paid request, settle metered cost and release failures. Test 20 simultaneous users, retry and cancellation, per-provider stop, billing and audit reconciliation. Verify Gemini, OpenAI, Claude and Perplexity separately with explicit spend limits. Reject duplicate charges and unbounded work. |
| 5. Managed local launch | 4 | 18–30 | With sandbox billing and mock registrar and verification only, review an expiring itemized quote, domain rights, renewal, taxes and refund terms. Exercise 20 concurrent attempts, duplicate webhook, price change, unavailable name, handover and recovery. Commission live providers separately only after authorization. |
| 6. Growth | 4 and managed pilot learning | 12–18 | Two existing-site owners each get a source-backed baseline within five minutes, three fixes, one approved and verified change and one consented lead traced to a disposition. Establish separate provenance for Google AI Overviews, search results and direct model answers. Require scoped OAuth and owner approval for Google Business Profile edits. |
| 7. Advanced and wider release | 6 and agency demand | 15–25 | A pilot agency manages three authorized businesses, multiple locations and roles. Two comparable report periods, evidence and exports must reproduce. Deny wrong-client reads, queued work and downloads after revocation. Review acquisition cost, renewals and provider bills before expansion. |

Total remaining estimate is **64–107 engineering days**, approximately 13–22 five-day weeks, excluding external waits. Simple merchant readiness is the first 11–20 days of that estimate. These are forecasts. Record the real baseline before treating any target as a result.

## Competitive position to test

Official product pages checked on 31 December 2026 IST. These are vendor descriptions, not hands-on performance results. Competitors have overlapping capabilities. No claim of exclusivity, market leadership or higher rankings follows from this review.

| Alternative | Existing capability advertised | Growbhaya design choice | Trial metric |
|---|---|---|---|
| [Wix](https://www.wix.com/ai-website-builder) and [Hostinger](https://www.hostinger.com/ai-website-builder) | Generate and edit a site from a prompt. Wix also advertises SEO checks and AI visibility. | A spoken local brief, an editable printed list and a shop-specific draft precede the publication decision. | Time and corrections to an accurate public catalogue and one customer enquiry. |
| [Dukaan](https://mydukaan.io/) and [Shopify Sidekick](https://www.shopify.com/sidekick) | Store operations, AI-assisted work and draft review. | The next job is selected from actual shop activity. No model call is needed to decide whether to open a pending order or a lead. | Taps, wrong changes and paid requests to handle a return and follow-up. |
| [Semrush](https://www.semrush.com/ai-seo/overview/) and [Ahrefs Brand Radar](https://ahrefs.com/brand-radar) | SEO research, AI visibility, competitor and brand tracking. | Use a short Reach view for the merchant. Preserve source detail, review a specific change and verify it for Growth. | Time to first proven fix and a consented lead, with comparable provider, locale and date evidence. |
| [BrightLocal](https://www.brightlocal.com/) and [OtterlyAI](https://otterly.ai/) | Local rankings, listings and reputation, or cross-engine mentions and citations. | Show approved rivals and separate missing evidence from measured zero. Use location-specific reports for authorized teams. | Repeatable results and time to deliver three separate reports, with no cross-client exposure. |

Run equivalent tasks with the same approved inputs, comparable plan rights and balanced test order. Include failures, cost, help requests and corrected errors. Do not count a browser fixture as a merchant study. Revisit the product if anyone publishes without approval, required steps increase, a workspace leaks or delivered contribution turns negative.

## Deployment and reversal

The new local path remains behind SIMPLE_SETUP_WORKSPACES. Existing shops without localOffer keep the established workflow. The optional industry field and approval flag require server readers before a client rollout. No migration rewrites existing profiles. Do not roll back to a writer that can publish a managed draft without owner approval. Stop new enrollments, retain the review guard, disable optional providers and preserve draft, audit, payment and access histories. For a published mistake use the owner unpublish control. Existing business payments, domain ownership, mail and DNS records are untouched.

Both domains already point at AWS. Hostinger is the registrar and Route 53 is authoritative. Diagnose exact Amplify resources, PR integration mappings and ownership before any quota change. Leave active environments and DNS intact. Confirm a separate staging API and database before an external pilot. A successful frontend bundle alone does not provide staging acceptance.

## Candidate evidence · 31 December 2026 IST

- Node 24 passed **371 tests** (83 client, 281 server, 7 upgrade) with zero skipped, ESLint and both default and quick-signup builds. Both runtime audits reported zero known vulnerabilities. Chromium passed 18 browser scenarios with fixture APIs across 320–1440 px.
- Account and billing scenarios used an isolated replica set. Wrong workspace, admin publication, stale or modified approval and simultaneous publication attempts were exercised. Only the successful approval produced a publication event. Concurrent setup reservations admitted eight of twenty against an eight-slot test limit. Signed billing replay, refund and plan retention used a gateway double. A backup of 34 synthetic documents restored into a separate database with zero failures.
- Chromium with the isolated API and MongoDB covered registration and test OTP, consent, real in-browser recognition of a synthetic English list, edits, undo, private save, cancellation, owner publication, QR, a consented test enquiry, correct dashboard priority, unpublish and public 404. Voice responses were simulated. The shared guest throttle initially blocked the last checkout assertion. The fixture now models a separate signed-in buyer behind a loopback proxy, keeping the same production throttles. The rerun passed cash on delivery, returns, reconciliation, refunds, simultaneous reward use, last-item contention and intake pause.
- Recheck [CI at the PR head](https://github.com/Hemu12344/growbhaya/pull/33/checks) before promotion. No production DB, provider credentials, live traffic changes, real purchases, sensitive identity data or live money were used. Merchant time targets and cost assumptions remain unverified in the field.

## Follow-up increment

The [managed store pilot](managed-store-pilot.md) records the next gated increment, including customer-selected shop templates, stock setup, delivery updates, an optional sandbox price review, browser metadata and latest local test evidence. It does not close the managed provisioning, real provider or paired staging gates.

## Adaptive entry follow-up

See the [landing comparison, guided website and client setup, evidence and rollback](adaptive-entry-pilot.md). These isolated results advance the first three entry paths. Paired staging, provider checks and field timing remain open. The engineering estimates above have not been re-baselined.
