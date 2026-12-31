# Local merchant store and registration tests

## What ships

A guided local owner with an active business and an offer can open **My store** from Simple Mode, even during the existing 30-day trial. The store is a catalogue on Growbhaya. It does not create a hosted merchant website, DNS records, a payment link or a new subscription. Sharing is optional. The existing website builder, merchant commerce and login paths remain separate.

1. Review the business name, city and product list from setup. Edit in English, Hindi or Hinglish. Type prices in rupees, including Devanagari digits, or leave them blank for a quote. Add items manually or use the existing photo and voice review flow. The current capture tool reads up to five labels per batch and operates on the first 20 rows. Additional rows can be typed.
2. Save the private draft. Check the customer preview and approve that revision to get a link and QR. An edit cannot silently replace a public listing. Disabling the link retires the QR permanently. A later approval creates a new address.
3. Buyers can browse without an account at `/store/:slug`, search catalogues over five items, select up to eight distinct items and request a callback with explicit consent. Quantities are limited to 99 per item. Totals are estimates shown only when every selected price is present. The server resolves item names against the published version. One enquiry creates a new Website lead for the matching business in the existing customer inbox. A stale version requires a reload. The buyer makes no purchase or reservation.
4. Preview the first website directly from the dashboard or copy a snapshot of the approved store with one tap. The builder shows the first 20 labels and prices, discloses this limit, and leaves the full catalogue intact. The shortcut disappears for an existing draft. There is no automatic inventory sync. A seller must confirm the separate website draft and approve any future release.
5. Select the design by voice or touch. Try “second design”, “हरा रंग” or “doosra design”. The browser's speech service requires consent. Uncertain or conflicting directions ask for a clearer choice. The owner can undo before saving. These commands only select styles. They never trigger publication or checkout. Optional shop photos are compressed on the device and can be removed before approval. Only use images the owner has the right to publish. Never upload identity documents.
6. The hosted website keeps its own Udyam, Aadhaar, GST, registration and owner review checks. A catalogue approval cannot satisfy any of them.

## Provisional plan limits

The plan name and expiry come from current server entitlements. The item caps below are an initial operating choice. Review usage and contribution margin before making new pricing commitments. The setup credits already exist and depend on AI rollout. A cap is not a promise of AI availability.

| Plan | Catalogue items per business | Setup credits per month if enabled | Separate website tools |
| --- | ---: | ---: | --- |
| Trial | 5 | 3 | Three single-page designs |
| Starter | 15 | 10 | Nine multi-page design and palette combinations |
| Growth | 30 | 30 | Advanced galleries, services, bookings and commerce tools |
| Max | 60 | 60 | Growth tools and a full-width Signature cover |
| Enterprise | 100 | 120 | Max tools and an interactive Showcase of catalogue items |

There is no change to subscription prices, billing periods, checkout switches or legacy quotas. No custom hosting or domain costs are included or collected. On expiry or suspension, or a downgrade below the size of a published catalogue, public reads and enquiries close. The draft survives. An existing approved link can work again once eligible unless the owner has disabled it. Owners can replace an oversized listing by reviewing and approving a smaller draft.

## Release and rollback

- The additive `LocalMarket` collection uses the business ID, workspace and owner as the scope. Slugs use 128 random bits and a unique index. No backfill. Writes use revision checks and a MongoDB transaction with an audit entry. Enquiry retries use the scoped request ID and the lead collection's unique primary key. The server rate limits enquiries by IP. A buyer's callback details go to the existing lead record, never to the public listing.
- `LOCAL_MARKET_ENABLED=false` disables management and public access without deleting data. The default on setting is restricted to local owners with a local offer and an eligible workspace. Revert the release through the normal PR and CI path if required. Keep additive records and previous subscriptions intact.
- Set `LOCAL_STUDIO_ENABLED=false` to withdraw the guided voice and new design choices. Previously saved designs retain their appearance. A saved template from a higher tier stays available for reading on downgrade. Choosing a compatible design and saving again requires explicit review. The API checks the current plan during save, restore and quote. Existing premium websites without the optional style fields keep their previous layout.
- Real registration with an SMS provider and DLT is deferred. See [the Twilio Verify test setup](india-sms-setup.md). Existing email login remains available. The document simulator requires a private test process and a test-only injected issuer. No production switch installs it. Receipts are short-lived, scoped to workspace, business, name and owner, and held in process memory. No ID or document upload fields exist in the rehearsal.

## Evidence and reproduction

Local verification uses Node 24, a disposable loopback MongoDB replica set named rs0, Python Playwright and Chromium. No production data, real provider messages, identity documents, payment or purchase are needed.

```sh
cd client
npm run lint
node --test scripts/*.test.mjs tests/*.test.js tests/*.test.mjs
VITE_API_URL=/api VITE_QUICK_SIGNUP=true npm run build
cd ../server
npm test
node --test src/services/*.test.mjs
NODE_ENV=test node scripts/mobile-signup-pilot.mjs
NODE_ENV=test node scripts/dual-registration.mjs
NODE_ENV=test node scripts/cash-pilot.mjs
```

The registration CI entry point also runs `local-market.mjs` and `guided-registration.mjs`. The latter installs the synthetic verification issuer in its own isolated app. Its browser test exercises GST rejection, success, expiry and revocation, then checks that a revoked receipt cannot launch a site. The SMS exercise intercepts Twilio's HTTP boundary. Real carrier delivery and device autofill remain unverified.

### Local results

The server suite passed 322 checks, the upgrade suite passed seven and the client suite passed 129. Lint and the production browser build passed. The build retains the existing large-bundle warning. Separate isolated exercises covered consent, OTP expiry and replay, three sign-in paths, login recovery, isolation, a cash order through return/refund and a private merchant launch. Browser samples include a 100-item catalogue at 320 and 1280 pixels and Classic, Signature and Showcase layouts at 360 and 1280 pixels. Live account creation, message delivery, document submission and purchases were excluded. See the release PR for CI results and the deployed revision.

## Remaining gates in order

| Work | Acceptance evidence still needed | Estimate in engineering days |
| --- | --- | ---: |
| Simple store pilot | Three consenting merchants complete first listing, QR and lead follow-up. Record failures, time to first enquiry and upload corrections. Review spam, price clarity and privacy. | 2–4 |
| Paid website handoff | Extend the first-site preview to selective imports over 20 items, reconcile inventory changes with review and test reversal on a paid pilot. | 3–5 |
| Managed launch | Test quote, separate recurring costs, cancellation, verified ownership, revocation and reconciliation. External credentials and owner approval precede any real launch. | 5–10 plus external reviews |
| Growth | Two existing sites show a measured baseline, an approved change, verification and an attributable test lead. | 4–7 |
| Reliability before paid scale | Verify spend limits, queue backpressure, recovery and 20 concurrent users before expanding paid traffic. | 3–5 |
| Advanced | Three properties pass permission, cross-tenant isolation and separate client report checks. | 5–8 |

Estimates cover engineering and verification, exclude waiting for third parties and overlap with the [existing roadmap](adaptive-roadmap.md). Provider enrolment, genuine merchant pilots, cost evidence and owner sign-off remain separate release decisions.
