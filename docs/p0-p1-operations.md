# Store and website release guide

This change builds on the V2 buyer and order review branch. Keep public activation independent of code review. Provider secrets belong in the hosting secret manager. Never paste credentials, OTPs or card data in issues or test reports.

## Owner walkthrough

1. Open an eligible website or store, choose **Design cover & logo**, then create a heading or request a metered design. The workspace starts empty. Use phone, tablet and desktop to adjust position independently. Move, resize, change layer order, edit text, choose colours or export the initials as SVG. A public button always uses the existing page action. A catalogue button focuses the item list. Only the full website editor supports gallery photos.
2. Review every screen for legibility. Apply the cover to the private working copy, save, reload, then publish separately. The current cover is limited to the homepage. A separate editorial collection has its own cover. This is not a general freeform editor for all pages. Starter, Growth, Max and Enterprise allow 5, 8, 12 and 12 layers respectively. Trial onboarding keeps its existing verified design path.
3. For Growth and above, open Business operations. Website-only businesses get the domain screen. Other owners can grant an active workspace member either assigned delivery or payment-register access for 1 to 90 days. These grants do not alter existing administrator privileges. Revoking or changing a grant removes assignments. Confirm deliveries through the store. The courier sees only assigned orders in transit and can report a handoff. The owner still verifies cash, completion and refunds. Shiprocket tracking uses the existing scoped AWB connection. It does not book labels or provide GPS.
4. Accounts lists fulfilled paid orders, with refunded amounts and CSV journal lines in INR. Each page contains up to 100 orders. Match posting keys on import. Review each draft and place of supply before issuing a legal tax document. The optional bridge submits payment journals, not statutory invoices or tax returns.
5. Owners can opt their own supported HTTPS device into 30 days of push alerts. On iOS use a supported installed home-screen web app. WhatsApp subscribers send START with the one-order code from their checkout number. STOP cancels for that sender and business. The scheduler uses the latest status and a single reminder after a pickup has been ready for 24 hours. Provider acceptance is not proof of handset delivery.

## Isolated verification

Use Node 24, dependencies from both lockfiles, Playwright with Chromium and a disposable loopback MongoDB replica set named rs0. Use a random fixture-only JWT secret and NODE_ENV=test for the server scripts. Build the client with VITE_API_URL=/api, VITE_QUICK_SIGNUP=true and AWS_COMMIT_ID set to the exact commit. Point ENTRY_DIST at the absolute build directory and set GITHUB_SHA to the same commit. From server, run the following as separate checks.

    node --test tests/*.test.js src/services/*.test.mjs
    node scripts/operations-fixture.mjs --browser
    node scripts/model-routing-fixture.mjs
    node scripts/whatsapp-otp.mjs
    node scripts/billing-fixture.mjs
    node scripts/release-fixture.mjs
    node scripts/cash-pilot.mjs

The launch fixture in CI uses a separate disposable database for restore. Never point a fixture at production. In client, run the normal tests, lint, application build and the separate public build with node_modules/.bin/vite build --config domain.vite.js. Keep the domain build on its own public-only origin.

## Provider activation

Use server/.env.example for configuration names. Only configure approved scopes. Each of the new external connectors is limited to one workspace and business per configuration. No credentials are embedded. The server does not schedule or start the external jobs on install.

- AI requires the existing metered model policy, rates, provider keys, model IDs, spending caps, AI_SPEND_WORKSPACES and AI_CANVAS_WORKSPACES. Run node scripts/model-check.mjs to check presence only. Validate real responses separately for Hindi, Hinglish and English on a service site, catalogue and full shop. Reject invented details, inaccessible labels, clipped copy, duplicate actions or names the owner did not supply. Record approved spend and the rate-policy revision.
- Checkout and OTP keep their existing separate merchant and platform credentials. Verify a provider test order, duplicate callback, wrong amount, refund and replay before any live order. Verify actual delivery to a consented test device, expiry and retry. Use a separate environment for recovery drills. Redact sensitive details and keep the production switches off until approved.
- Use the existing WhatsApp signed webhook, pilot business sender, dispatch permission and an approved utility template with one status field. Set ORDER_WA activation to approved only after testing sender ownership. Run node scripts/order-alerts.mjs on a short schedule. Inspect pending or unknown attempts before any intervention. Set ORDER_PUSH activation to approved only with a VAPID key pair and mailto contact. Verify foreground and background delivery on supported phones.
- The optional HTTPS accounting receiver must support Idempotency-Key and acknowledge the exact key in the accepted field of a successful JSON response. Verify X-Posting-Signature as HMAC-SHA256 over X-Posting-Time, a dot, then the unchanged UTF-8 request body. Validate time and reject replay. Journal amounts use paise. Restrict LEDGER_APPROVED_HOST to a trusted external hostname, restrict egress, set an explicit LEDGER_FROM date and enable LEDGER_APPROVED only after sandbox reconciliation. Schedule node scripts/ledger-sync.mjs. Review pending or ambiguous records manually. This is a generic connector, with no native Tally or Zoho integration.
- Attach deploy/domain-entry.mjs and the client domain build as a dedicated Cloudflare for SaaS origin. Bind the assets as ASSETS with worker-first routing and no HTML redirects. Set API_ORIGIN to the matching HTTPS backend origin without /api. Never attach this worker to the admin or primary app host. Set DOMAIN_TARGET to the dedicated edge hostname. Use a custom hostname token restricted to the SaaS zone. The optional create-only DNS token is separate and restricted to one client zone and hostname. Use the owner-provided TXT record before connecting. A non-Cloudflare DNS zone needs a manual CNAME. Set DOMAIN_ACTIVATION to approved only with owner consent. After owner connection, schedule node scripts/domain-check.mjs every 15 minutes. Access requires a live eligible site, verified hostname and active TLS check within 24 hours. Verify cached assets, payment origin, bookings and unpublishing on an authorized test subdomain. Domain purchase, transfer and apex hosting are outside this flow.

## Pause and rollback

Stop workers and switch off the relevant provider activation flags. Pause a domain before changing routing. Remove provider records only after coordinating the DNS cutover and preserving ownership. Disable new cover edits with RESPONSIVE_STUDIO=false, retaining the saved/public reader. Keep compatible code available for existing designs. Recheck the previous deployment on a separate database restore before routing traffic. Preserve invoices, receipts, histories, customer access and audits. Do not mark any live requirement complete based on local tests alone.
