# Growbhaya · Commercial pilot review

31 December 2026 IST · [Three-week plan and latest checks](three-week-launch.md) · [Draft PR 33](https://github.com/Hemu12344/growbhaya/pull/33) · [Initial audit](adaptive-roadmap.md) · [Release checks](phase-2-verification.md) · [Merchant pricing](managed-store-pilot.md)

**Keep production unchanged.** This review supersedes the delivery status in the earlier plans. Only the isolated engineering checks can close in this batch. The user trials, account approvals and paired staging release remain open. No branch deletion, account change, DNS change, subscription update, real charge, domain purchase or government verification was made.

## How the experiences differ

| Person | What changed | What requires a decision |
|---|---|---|
| Local merchant | A four-destination mobile bar follows the selected shop. Eligible stores show orders and products. Enquiry businesses show website and reach. Today and 7 days use India calendar days. The numbers cover recorded visits, website-source leads and, where entitled, orders placed in the period with net paid after refunds. Test orders are excluded. | Review shop facts, choose a design, approve the private draft and decide separately whether to publish the exact saved revision. A simulated annual service quote and private rehearsal cannot publish. Access to the detailed dashboard still requires a request and a platform decision. |
| Existing-site owner | A Growth overview combines website leads for two consecutive complete UTC weeks with profile checks and unbranded answers from up to 20 scans. It ranks up to three observed issues using the existing SEO action plan. Owners can edit proposed titles, headings and descriptions and download manual instructions. | The owner chooses one issue and approves tracking. Apply the change in the existing site editor. A new audit must start after approval with the same final URL, audit version and a comparable HTTP 200 check. A pass verifies the check only. It cannot prove the specific text was installed or that it caused a ranking or revenue change. |
| Agency | A team overview shows the first 100 active businesses by ID, city, category and weekly website leads. Existing AI portfolio and competitor tools remain available under the same entitlements. Each report includes current and prior lead counts, wins among current leads, tracked competitor count and open recommendations. | Owners approve or withdraw one exact report. Owners, admins and agency managers on eligible plans can download the approved single-client HTML. Changed numbers, date window, workspace, property, plan or revision invalidate the old request. Downloaded files cannot be recalled. No automated sharing. |
| Platform operator | Operations displays enrolled providers, usage, configured caps, held amounts and unresolved requests. Super admins can pause or resume one provider and review the oldest 25 holds older than five minutes. | Every control change requires confirmation and a reason. Reconcile only from provider evidence. A free attempt releases its hold, a billed review retains the conservative token allowance. Pausing affects new reservations in enrolled workspaces. It cannot cancel a request already sent. |

## Enable one cohort at a time

Use a MongoDB replica set. Leave allowlists empty until staging is isolated. For pilot switches, supply comma-separated workspace ObjectIds. The wildcard works only in tests. Keep legacy plans, consent records, credits and provider callbacks intact.

1. Pair an isolated API and web build. Run the [release probe](phase-2-verification.md). Keep payment and registration adapters in test mode. Do not run the fixture scripts against a shared database.
2. Use SIMPLE_SETUP_WORKSPACES, ADAPTIVE_ENTRY_WORKSPACES and the existing VITE_ADAPTIVE_HOME build option as described in [entry pilot](adaptive-entry-pilot.md). Enable OUTCOME_DESK_WORKSPACES only for the selected Growth and Advanced cohort. Active plan, role, local access and paid tool checks still apply. An agency preference alone grants no portfolio rights.
3. Before adding model calls, configure AI_SPEND_POLICY and AI_SPEND_WORKSPACES on both API and workers. Add AI_SCAN_EXTENSIONS_WORKSPACES only for opted-in users. Set matching ANTHROPIC_MODEL and ANTHROPIC_API_KEY or PERPLEXITY_MODEL and PERPLEXITY_API_KEY through secret management. No key belongs in a frontend bundle. Claude and Perplexity are opt-in direct answers in manual scans. They are excluded from automatic provider selection. Gemini and OpenAI retain their existing paths. Direct answers are not Google AI Overviews or proof of a Google result.
4. In development or staging only, enable MANAGED_QUOTE_WORKSPACES followed by MANAGED_LAUNCH_WORKSPACES for eligible local owners. Approval binds amount, plan, address, expiry, business, actor and revision. One receipt and an exclusive test address are committed together. The mock authority check verifies the owner scope only. HMAC events are internal to the in-process payment double. There is no payment ingress or legal identity check here. The lease expires with the quote. Cancellation and local page edits reverse the reservation. A new quote rechecks terms. Lease expiry is logical and receipts remain available for audit. Simulated HTTPS and DNS cannot serve a site.
5. SHOP_HTML_WORKSPACES additionally requires Simple setup, an eligible active business and a public industry profile. The build pipeline must supply the trusted matching frontend index at server/public/shop-shell.html with an exact RENDER_GIT_COMMIT revision tag. Only route explicitly enabled shop homepages and their sitemap paths on the canonical web origin to GET /api/presence/public/:slug/document and /api/presence/public/:slug/sitemap.xml. Serve the matching assets on that origin. Subpages and cart routes still use the SPA. Test CSP, assets, forms, actual canonical links and 404 after unpublish before changing routing. Unmatched shells return 503. Non-production responses request no indexing. No AWS rewrite is active.

### Budget configuration

All monetary policy values are integer INR paise. Rates use paise per million input and output tokens plus a positive fixed contingency per attempt. These deliberately artificial sample rates and model name are only for fixture testing. Replace them with approved provider rates, exchange allowance, fees and plan budgets before a paid pilot.

```json
{
  "version": "fixture-only",
  "plans": {"trial": 40},
  "planTokens": {"trial": 10000},
  "providers": {"gemini": 50},
  "providerTokens": {"gemini": 20000},
  "rates": {"gemini/sample": {"input": 10, "output": 10, "fixed": 9}}
}
```

The shared ledger uses one UTC month per workspace and provider. It reserves prompt bytes plus 512 overhead tokens and the requested output cap before each network attempt. Unknown model, missing budget, suspended plan, unpriced grounding and paused providers block metered requests. Measured usage settles the reservation at configured rates. A measured overrun trips the provider stop. Missing usage, worker loss and ambiguous failures hold the reservation. Keep external provider spending limits enabled. This is an estimate and does not replace invoice reconciliation. Tool quotas, monthly scan rights and customer credits remain independent. Existing workers reserve scan quotas before enqueue. Currency reservation happens at transport time. Durable queued drafts, cancellation and pre-enqueue currency reservations remain open.

### Storage and reversal

New collections only. TestAddressLease, TestLaunchReceipt, AiSpendBucket, AiSpendGate, AiSpendEntry, WebsiteCheckReview and ClientSignoff use MongoDB primary keys for uniqueness. Additional indexes support audit and lookup. No backfill or destructive migration. Presence.launchQuote stores an optional rehearsal summary. Scan, competitor discovery and evidence provider enums now additionally accept claude and perplexity. Deploy readers before writers. Keep readers compatible when rolling back if extended-provider records exist.

Disable the affected desk or mock cohort first. Remove public routing before reverting the paired shell. For spend incidents **pause providers while keeping metering enabled**. Disable extra scan providers, stop new paid work and drain workers before reverting the cost layer. Removing metering alone restores legacy behavior. Preserve holds, receipts, published pages, history and audit logs. Continue accepting legitimate payment callbacks and reconcile any outstanding provider event independently.

## Remaining release sequence

Engineering days are estimates for one experienced engineer with dependencies ready. They exclude provider approvals, recruitment and pilot observation. Do not schedule wider release solely from this table.

| Gate in order | Dependency | Exact exit evidence | Days | Main risk |
|---|---|---|---:|---|
| P0 · existing Phase 2 | AWS console, isolated Render service, staging DB and secrets | All required checks on one revision, AWS branch inventory reconciled, deployed revision pair verified, both hostnames pass login and session preflight or approved canonical redirect, SMTP, recovery, MFA, refund, restore and rollback rehearsed | 2–4 | Production traffic or stale build in staging |
| P1 · entry | P0 and three new users | One user per intent finishes unaided, resumes after interruption, confirms facts and retains workspace, language and entitlements | 2–4 | Wrong routing or repeated questions |
| P2 · shop | P1 and three real merchant devices | Grocery, salon and service owners each reach a reviewed page plus a test enquiry or order in ≤10 minutes. Verify voice, photo correction, rollback, human support and manual fallback | 4–8 | Device accuracy, wrong public fact |
| P4 · reliability before paid expansion | Approved model ceilings and provider test accounts | 20 distinct authenticated pilot users run mixed scans and drafts. Pre-enqueue holds, cancellation, restart and invoices reconcile. No overrun, lost ledger entry or cross-workspace result. Verify each paid provider under a hard cap | 6–12 | Unknown tool charges and retries |
| P2B · managed launch | Prior gates and registrar, verification, payment and hosting approvals | Provider sandbox proves 20 jobs, replay, failure, transfer, refund and recovery. Then three separately authorized merchants verify ownership, DNS, TLS, mobile checkout, renewal terms, handover and actual margin | 15–25 | Domain rights, compliance and external failures |
| P3 · Growth | Authorized customer sites and data sources | Two owners each record a baseline within five minutes, approve one fix, pass a comparable recheck and follow a consented lead to disposition. Validate scoped Google integrations and withdrawal independently | 8–15 | Incomparable evidence and false attribution |
| P5 · Advanced | P3 and agency demand | One paying agency validates three properties, location assignments, roles, two reporting periods and revocation across requests, queued work and downloads | 8–15 | Client disclosure and low paid adoption |

### Deployment observations

Read-only checks on 31 December returned HTTP 200 and the same shell for both public domains. Neither production frontend exposed a revision. Render readiness reported ready without a revision. Login preflight allowed www, while the apex response lacked the allow-origin header. The isolated candidate passes both domain checks and denies an unlisted origin. Only one live Render service was visible. No separate staging service, AWS account inventory or Hostinger DNS controls were available. A functioning PR preview cannot establish that an account-wide branch quota has been resolved.

## Reproducible engineering evidence

Application revision 6261459. A clean archive using Node 24 and a local MongoDB 7 replica set passed the following checks. All accounts, shops, browser entries, provider answers and receipts were synthetic. The operator address, customer contact data and payment keys on production were never used.

| Check | Result |
|---|---|
| Unit and upgrade | 292 server, 7 upgrade and 92 client tests passed. No skips. Client lint passed. Both production dependency audits reported zero known vulnerabilities. |
| Server fixtures | Launch, account, subscription billing, commercial and rehearsal scripts passed. Backup restored 34 synthetic documents to a separate database with zero failures. |
| Concurrency | 20 approvals recorded one decision. 10 duplicate rehearsals returned one receipt. 20 distinct simulated launches succeeded. A conflicting address, invalid payment, wrong business, failed DNS and failed hosting could not leave a paid reservation. Retry after rollback succeeded. |
| Cost controls | 20 competing calls admitted exactly four under the artificial cap. A separate 20-workspace test verified scope and an independent token ceiling. Disabled access, provider pause, stale revision, untimely review, replay and unresolved usage were exercised. The two new model transports ran against in-memory doubles. |
| Paired release | Clean root and quick signup builds, www, apex, permitted preview and denied origin, responsive onboarding, initial HTML, sitemap and unpublish checks passed. Growth proposal approval and text download, three-property client approval, HTML download and withdrawal, and platform pause and resume ran in Chromium at 320, 390 and 1280 px. |
| Responsive fixtures | 19 storefront, navigation and access scenarios plus 3 adaptive entry scenarios passed in Chromium. |
| Commerce | The real local API and browser exercised voice and photo review, rejection and retry, quote, mock receipt, publish, enquiry, seven-day results, four quick links, unpublish, COD, courier consent, refund, stock and reward conflicts. A direct dashboard reload initially lost the selected shop for navigation. The fix is covered by a required four-link assertion. |

Run the two jobs in [launch-readiness.yml](../.github/workflows/launch-readiness.yml) with the repository's test-only loopback environment. Recheck the PR head after every push. A green PR is only one part of the release gate.
