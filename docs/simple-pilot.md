# First local shop pilot

31 December 2026 IST · Opt-in development increment after [Phase 2 integration checks](phase-2-verification.md). Production remains on hold.

## Customer journey

1. A verified workspace owner with no existing business chooses the local route or asks for guidance. The sample dashboard is read-only. Existing website and portfolio choices hand off to the current detailed setup. The separate Growth and Advanced implementations remain on the [roadmap](adaptive-roadmap.md).
2. Select Hindi, Hinglish or English. In this India pilot, enter the name, town or city and what the business offers. A PIN alone is insufficient for the existing business model. Do not infer a city from a PIN or guess products, prices, tax or stock.
3. Review the facts and edit the category. With a configured setup provider, the owner can request categories and a short description. The assistant uses the existing setup budget. Nothing is sent to AI until the owner asks. Choosing suggested text is optional and the owner can edit it. Manual entry works without a key or quota.
4. Confirm the private profile. The existing website builder reuses it. Website publishing, activating commerce, taking payments, messaging and ordering a domain are separate operations. The dashboard links to existing website, enquiries, reach, content, reviews and growth tools. Eligible store owners can go directly to products and orders.
5. Local owners stay in Simple until they ask for Advanced and Growbhaya approves. The local entry, action panel, access request and reach summary use the chosen language. Linked legacy tools keep their existing language coverage.

## One business, two levels of detail

A local shop receives the same services as a customer with an existing site under the same plan and role. The managed setup is a different starting point. Dashboard access never grants a plan, extra usage, a business role or platform privileges. Switching the view does not purchase a service or duplicate data.

**Meri reach dekhein** opens /dashboard/reach for the selected business. The page uses the existing SEO profile checks and selects one missing detail to fix. After publication, the page also checks the public name, location, description, catalogue and hours. It reads the live snapshot and ignores private drafts. It can use the published Growbhaya URL when no external URL is set, without changing the Business record. A website check requires an eligible plan and confirmation. It can contact the public site and PageSpeed. An optional requestedUrl on new WebsiteAudit records preserves the target through a redirect. Legacy records still match by final URL. Technical checks measure the HTTP response, which can contain a shared application shell. They do not prove that a search engine has indexed the shop.

The same GEO evidence rules apply in both views. The summary considers up to 20 recent completed scans, excludes invalid, branded and uncertain answers and distinguishes no eligible answers from zero mentions. Only approved competitors appear. Verified mentions and grounded citations require the existing evidence entitlement. For a shared host, a cited link must match the merchant's page. Opening this summary never starts a paid scan. The scan link preselects a matching active business. The customer reviews provider choices in the existing tool.

| Who | Action | Expected outcome |
|---|---|---|
| Newly enrolled local owner | More → Account → Request access | Advanced stays hidden and a pending request survives reload. Tools continue to work. |
| Growbhaya platform owner | /owner?tab=Access → Pending → Approve or Decline | Confirm a decision for that user and workspace. A concurrent or stale decision fails with 409. |
| Approved customer | Refresh account status and choose Advanced | The same business and plan open with detailed navigation. Switching back to Simple remains available. |
| Growbhaya platform owner | Access → Approved → Revoke | Server forces Simple for that membership. A visible pending or approved session refreshes on focus or within 60 seconds. The customer can request again. |

The access queue requires the existing super_admin role. Self-approval and decisions from the target workspace are denied. Each transition is committed with an audit event and revision check. The optional memberships.advancedDashboard field and sparse status index require no backfill. Existing memberships without a policy keep their prior access. An approved switch also requires the existing tool-level grants.

## Assistant and website styles

Only a newly guided shop with confirmed localOffer, an enrolled owner and Simple active gets the new website assistant. Previously purchased editor and store permissions remain. Businesses that bring a website and agencies keep their original flow. Growth and portfolio dashboard work is separate. The local route uses one conversational question at a time. Customers can correct each answer, review the facts and confirm a private profile. The assistant suggests a category from the offer, with an editable fallback. The India pilot needs a city name. Keyboard input is always available.

The mic is optional and starts only after a tap and consent. Recognition is browser-dependent and may use the browser vendor's speech service. Growbhaya does not receive an audio recording. A transcript remains editable before submitting. The optional single-message extraction step separately names the configured provider and asks permission before transmitting text. It accepts only verbatim spans of the input. The model cannot approve, save or publish a business. Missing facts go back through the conversation. Keep identity, financial and contact numbers out of this flow.

The builder ranks combinations of the existing layouts, designs and palettes for grocery, food, fashion, beauty, health, education, fitness and services. Category recognition is a local rule, so browsing styles is free. Another category can be selected. Trial offers three looks. Paid plans offer nine combinations of three designs and three palettes, using the current multi-page renderer. Each preview uses the merchant's facts. After consent, the configured provider can shortlist three distinct options. An invalid response leaves manual browsing available. The customer makes the final selection. No prices, testimonials, availability, tax or stock are generated. The optional editor remains available for precision. A private save needs confirmation. Publication is separate and still requires registration where applicable. Publication, unpublication and draft changes by an enrolled merchant are recorded with the revision in the same transaction. An admin cannot publish a newly guided local shop for the owner.

| Plan | Monthly setup credits proposed for testing | Existing website entitlement |
|---|---:|---|
| Trial | 3 | Basic public page, profile, catalogue and enquiry |
| Starter | 10 | Premium multi-page styles and optional AI copy |
| Growth | 30 | Detailed services, FAQ, gallery, bookings and store tools |
| Max (agency) | 60 | Growth website tools, larger allowance and existing portfolio tools |
| Enterprise | 120 | Existing advanced website tools and higher allowance |

These are pilot limits, with no pricing change or charge. Max and Enterprise do not have separate visual tiers in this increment. One successful new extraction, AI style shortlist, uncached suggestion or guided website generation uses one setup credit. No setup credit is used for ordinary replies, template selection, preview, saving or approval. Daily website generation and hourly suggestion limits still apply to attempts, even if a provider fails. AI visibility scans use the existing scan and response limits.

LocalSetupCredits stores one document per workspace and UTC calendar month. A conditional update reserves capacity across models. The ledger records the actor, operation, provider, timestamp, state and a digest, without the submitted text or model output. A matching request in the two-minute window cannot consume another credit. A failed provider releases the reservation. Abandoned reservations stop counting after two minutes. Plan changes within a month keep usage. In a network failure after successful generation, delivery of that result is not guaranteed. Add durable result retrieval and reconcile monetary cost before paid rollout.

| Capability | Implementation and external gates |
|---|---|
| Single-message extraction and style shortlist | Server-only SIMPLE_BRIEF_PROVIDER and SIMPLE_BRIEF_MODEL are unset by default. Choose one of gemini, openai, claude or perplexity with its corresponding GEMINI_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY or PERPLEXITY_API_KEY. Test doubles only. Validate exact model, privacy controls, disabled search for extraction, output limits and actual pricing before enabling. |
| Profile suggestions and website copy | Existing Gemini and OpenAI adapters. The local website path uses one provider per request. The existing daily advisor cap remains. Premium copy cannot change the selected design, stock, commerce settings, prices or booking status. |
| AI visibility and competitor evidence | Existing Gemini and OpenAI scans only. Claude and Perplexity visibility measurements need separate evidence collection and metering before inclusion. |
| Google | Existing Places search and profile links remain. Google AI Overviews require attributed search evidence with query, geography and time. Never treat a Gemini answer as an Overview. Google Business Profile management needs authorized account access, scoped OAuth, verified location selection, a change preview, approval and reconciliation. Neither new Google integration is live. |

For rollback, stop enrollment with SIMPLE_SETUP_WORKSPACES, clear the new provider selector, refresh the backend and retain policy readers and credit history. Never roll an active pilot back to a writer that ignores dashboard access or website approval. Validate the new collection and index creation on staging, review provider retention and credit costs, perform restore and verify a real-device speech fallback before rollout.

## Data and authorization

- The server evaluates SIMPLE_SETUP_WORKSPACES on the verified membership. The default is empty. Only an exact comma-separated workspace ID qualifies in production. The wildcard works exclusively with NODE_ENV=test. A disabled or old backend serves the existing flow. VITE_QUICK_SIGNUP controls how optional naming appears.
- Draft answers and category are stored on this browser under the authenticated user and workspace IDs. The draft stops being usable after seven days without edits. It is cleared on successful save or explicit discard. Browser data can be erased, so this offers same-device recovery only. Provider suggestions and unconfirmed description edits are transient.
- POST /api/experience/simple/confirm requires active plan, verified owner, strict input, explicit approval and an empty workspace. A transaction writes one Business, its owner's ExperiencePreference, a membership access policy, a PlatformAudit event and one SimpleSetupReceipt keyed by workspace ID. Identical retries return the original ID. Changed input, another owner, existing shop or archived record cannot overwrite it. The receipt holds IDs and a digest. An optional localOffer preserves the original approved offer for the shop page. Existing businesses need no backfill.
- Roll out the server first on an isolated replica set. Confirm create permissions for the new receipt collection. Use a synthetic workspace ID and the existing sandbox configuration. Roll back by clearing the allowlist, restarting the API and refreshing the session. Clearing the flag stops new enrollments. Keep the server authorization checks for existing enrollments, receipts, business records, preferences and history. No bulk updates or destructive rollback.

## Evidence and next decisions

The baseline tests cover concurrency, denials, replay, recovery and flag-off behavior. The browser fixture covers language switching, preview, validation, reload, network failure, session changes, AI quota failure and approval, mode switching, mobile navigation and handoff to the builder. AI responses and mail are simulated. Exercise an approved provider sandbox separately.

For a new PR revision, use the latest GitHub check for that SHA. From a fresh checkout with matching Node 24 dependencies and build variables, run `npm run build` at the repository root. Run `python client/scripts/verify-amplify.py "$PREVIEW_ORIGIN"` on the exact Amplify URL after it reports ready. This read-only check verifies HTML, generated assets and the merchant image. It cannot verify Render or an authenticated workflow.

For the next research gate, observe the first independent kirana, salon and service owners on their own phones. Measure first private profile time, first published page time, help requests, abandoned questions and AI cost. Compare with current setup. Stop the pilot for duplicate records, unapproved changes, broken resume or cross-workspace data. Do not expand before resolving observed blockers. Automatic recurring post-publication scans and fixes, voice-driven catalogue editing and photo catalogue drafts, automatic website extraction, complete localization, cross-device recovery and managed launch have not been added in this batch.

### Local results on 31 December IST

- Node 24 locked installs, ESLint, default Vite build, quick signup build and Amplify root build passed. Both production dependency audits reported zero vulnerabilities.
- 361 automated tests passed with zero skipped (78 client, 276 server, 7 upgrade). The isolated account and billing fixtures passed, including concurrent first-shop submission, owner-only access, changed payload conflict, retry after mode switch and disabling the feature.
- Chromium and MongoDB verified signup, OTP via a simulated mailbox, language choice, reload, retry, one private shop, no public listing, mode switching and prefilled website builder. A separate store owner checked the Orders shortcut and approved a buyer order. Trial accounts did not see store-only shortcuts.
- Synthetic API browser checks verified the existing setup with the flag off and the 320 px opt-in assistant. A simulated provider quota refusal left manual entry usable. A successful draft needed explicit selection and confirmation. A changed session could not submit the previous workspace's draft.
- Access tests covered viewer denial, rejection of a forced mode, denied self-service promotion, decline and resubmission, concurrent approval, revocation, audit counts and unchanged entitlements. Chromium at 360 and 1280 px verified the owner approval and revoke controls against synthetic API responses.
- The isolated browser verified the published test page had four of five public details. Its two synthetic AI answers produced one mention, one citation for that shop and one verified competitor mention. The scan handoff selected the same business. The unpublished trial showed no evidence, permitted competitor confirmation and kept the detailed dashboard locked after reload.
- Earlier [d973bd4](https://github.com/Hemu12344/growbhaya/commit/d973bd45d3958b0ff77588dd6ba90d4b65de23bc) passed five Actions jobs. Amplify e4pd8pqv94 matched seven HTML routes, 82 generated assets and the merchant image. Revalidate new commits independently.
- The 360 px signup now covers simulated microphone denial and acceptance, transcript review, editing, category ranking and switching, three looks, cancellation, one audited private draft, no public page and the optional detailed editor. A 320 px synthetic account covered provider consent, one-message extraction and quota fallback. API tests covered failed generation, retries, concurrent reservations, no overage and preserved usage on upgrade.
- A 390 px paid workspace exercised all nine options, a consented AI shortlist, a customer selection and the Services page. The four provider contract tests use simulated responses. No live provider spend was incurred.
- At [0304986](https://github.com/Hemu12344/growbhaya/commit/0304986c7d2af8b3ad1dbee7df9d46d4a6cafae9) five Actions jobs passed. Amplify 3z6nchf4fq reported BRANCH_LIMIT_EXCEEDED. Deployment 3zcblt5m8k succeeded. Nine routes, 85 assets and the merchant image matched a fresh build without the revision tag. An isolated browser rerun exposed timing differences during quote review and session closure. The fixture now waits for the real quote response and pending requests. The AWS account-level warning still needs inspection.

## Next acceptance gate

Use an isolated paired deployment to publish a test shop, compare its checked facts and evidence in both experiences, and measure indexing separately. For opt-in recurring work require explicit scope, a per-workspace spend cap, an idempotent schedule, cancellation, evidence timestamps and a reviewable action log. Stop on unpublish, suspended plan or exhausted budget. Never auto-apply a proposed change to a live site without approval.

## Guided catalogue and owner review

See the [completion plan and comparison](launch-plan.md) for the subsequent on-device list reader, home priorities, approved publication and remaining launch gates. This updates the earlier scope statement about photo drafts. The new reader proposes website labels only. Photo-to-inventory automation, prices, stock, handwriting recognition guarantees, paid-provider testing and recurring automatic edits are outside this increment.
