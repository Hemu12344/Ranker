# Phase 2 verification and rollback

31 December 2026 IST · First integration batch · **Hold production release**

The review candidate combines main 05076e7 and [#30 at 8817224](https://github.com/Hemu12344/growbhaya/pull/30) locally. Review this as one candidate. Recheck the combined diff and required jobs if either source moves. No release, provider activation, account promotion, registrar operation, DNS change or live payment is part of this batch.

## Changes under test

- **Registration.** Name, email and password are sufficient for the email path. Workspace naming is optional. The existing verified email, Google, trial, recovery, invitation and MFA paths remain. The server selects the first validly configured primary origin for secret-bearing links and rejects an invalid primary. Never derive it from a request header.
- **Shop setup.** Manual entry remains available. Keep GSTIN out of onboarding and preserve drafts. A synthetic declaration workflow can be enabled for individual test workspaces. No production verification adapter is connected. Tax drafts are separate. No raw Aadhaar is requested.
- **Reliability.** Match subscription events to provider order and payment records before granting or freezing access. Keep existing refund policy and existing subscription records. Scope new cash and points intake to an explicit workspace list with recorded owner approval. Pausing preserves pending orders and existing balances.
- **Operations.** The existing platform administrator can open `/owner?tab=Operations`, inspect configuration and confirm pause/resume for new accounts, new subscription orders or customer changes. Uses the existing audited site revision transaction. A shop owner gets no extra platform privileges. No keys or pilot member list appear in metrics. Configuration cannot prove provider availability.
- **Domains.** Preserve both HTTPS endpoints on Amplify, prefer www for production public links and allow exact production browser origins on Render. The current live bare domain still needs the API fix. Do not replace Hostinger delegation or edit the Route 53 zone to solve browser CORS.

## Local evidence

Node 24, MongoDB 7 single-node replica set, synthetic workspaces and Chromium. Core tests were rerun after the operator and domain changes at 8bcf83b. The fixtures use local mail and gateway doubles. No credentials, personal data or database dumps belong in this log.

| Check | Result and scope |
|---|---|
| Locked installs, lint, production build and root Amplify build | Passed. Simulated AWS_COMMIT_ID appeared in the built HTML. Both runtime dependency audits reported zero vulnerabilities. |
| Client tests, server tests and upgrade tests | 71 + 260 + 7 passed, no skipped tests. Includes exact domain/preflight and redacted settings tests. |
| server/scripts/account-fixture.mjs | Passed. OTP, session rotation, recovery, MFA, workspace switch, language separation, revoked membership. Platform changes require privileged role, reject stale revision, log one event and reject revoked role. 20 simultaneous reservations admitted exactly 8 setup suggestions for one workspace. |
| server/scripts/billing-fixture.mjs | Passed. Server price, failed retry reuse, annual switch, cross-workspace denial, raw signed callback, wrong provider identity, concurrent replay, one activation, refund and delayed capture. |
| server/scripts/launch-fixture.mjs | Passed on the integrated commerce code. Publish, pickup, cart, buyer OTP, coupon, returns, inventory, isolation and restore into a second disposable database. 34 restored documents and zero failures. |
| server/scripts/cash-pilot.mjs | Passed. 360 px signup and buyer, 390 px owner confirmation and dismissal, courier COD, remittance, return, refund, stock and points races, audited policy approval and rollback. |
| client/scripts/mobile-store-fixture.py | Chromium with fixture API. Store at 360/390/768/1440 px, public and workspace screens at 320/360/390/768 px, signup retry, manual correction and declaration. Platform controls at 360/1280 px, dismissal, conflict, confirmation and shop owner redirect. |

Reproduce in a disposable environment using [core checks](../.github/workflows/grovaya.yml), [production dependency audits](../.github/workflows/release-dependency-audit.yml) and [launch fixtures](../.github/workflows/launch-readiness.yml). A reused local database container hit its file descriptor limit. A fresh fixture with the explicit 8192 limit completed the restore. Never point the fixture scripts at a shared database. Use the draft PR checks for results against the exact pushed commit.

## Configuration, migration and rollback

| Control | Safe rollout | Reversal |
|---|---|---|
| VITE_QUICK_SIGNUP | true folds optional workspace naming on the client. Test both states. | Rebuild without the flag to expand it. Existing named workspaces are unaffected. |
| CLIENT_URL on Render | Confirm https://www.growbhaya.com as the first HTTPS origin before enabling recovery mail. Keep approved extra origins separate and explicit. Verify Google OAuth origins independently. | Restore the previously verified primary. Keep outstanding links reachable. |
| STORE_CASH_REWARDS_WORKSPACES | Empty by default. Stage with synthetic IDs only. Owner reviews and confirms the policy. | Remove IDs, restart and verify new intake is disabled. Retain upgraded readers, returns and callbacks until reconciliation. |
| REGISTRATION_TEST_WORKSPACES | Empty. Only works with NODE_ENV=test and explicit IDs. | Clear IDs. Existing sites and private drafts are unchanged. |
| SetupBudget | New collection with an automatic expiry index, no backfill. Atomic rolling hour per workspace and tool. 8 suggestions or 20 Places requests. No prompts stored. | Disable the optional provider if limits or index creation fail. Leave the collection intact. Manual setup remains available. |
| Store and business fields | Review optional fields and new indexes in staging. Back up and restore to an isolated database before production migration. Check existing order and subscription totals by workspace. | No destructive down migration. Pause intake and keep compatible readers. Revert UI first. Never drop customer orders, audit entries or payment history. |

## Release gates still open

1. Review required GitHub checks on the exact candidate. Verify branch protections and environment approvals with repository admin access. Resolve the relationship with #30 before merging anything.
2. Stage Render first and Amplify second against an isolated database. Verify the exact frontend and API revisions with `node server/scripts/check-release.mjs "$WEB_ORIGIN" "$API_ORIGIN" "$WEB_SHA" "$API_SHA"` using full SHAs. Repeat for each approved origin after promotion. The probe only reads public pages, health, pricing and login preflight. App preview checks never authorize a production release.
3. Exercise Google, invitation, email, MFA recovery, account isolation, real provider **sandbox** retries and signed callbacks in staging. Confirm deployed backup and restore, old client compatibility, owner access and rollback. Local doubles cover logic only. No live checkout or messaging during acceptance.
4. Run a merchant and buyer walkthrough on real mobile devices. Record failures, fixes, operating cost and support time. Stop on tenant leakage, duplicate grants, missed approvals or unexplained inventory changes.
5. After P0 acceptance, start [adaptive onboarding then Simple](adaptive-roadmap.md). Full localization, resumable intent routing, voice/photo drafts, managed launch with a mock registrar, separate Growth and Advanced dashboards and cross-provider monetary limits remain planned.

## Recheck of e778121 on 31 December IST

**Isolated integration passed. Keep production on hold.** This is the baseline for the first opt-in Simple increment.

| Evidence | Observation |
|---|---|
| [PR #33](https://github.com/Hemu12344/growbhaya/pull/33) | [Core](https://github.com/Hemu12344/growbhaya/actions/runs/52836579565), [both audits](https://github.com/Hemu12344/growbhaya/actions/runs/52836579594) and [both launch jobs](https://github.com/Hemu12344/growbhaya/actions/runs/52836579608) passed at e77812193a2e8a264704fb1eb2ab9bd13b0b795c. |
| [Amplify preview](https://pr-33-dud6--growbhaya-b9nwrd.amplify.app) | Attempt 6t0hie7qd3 reported BRANCH_LIMIT_EXCEEDED. Deployment vacv461n7n for the same revision subsequently succeeded and the GitHub check turned green. No quota increase or branch removal. Reuse this draft branch. |
| Artifact identity | The HTML lacked the revision tag. A clean archive build without injected revision exactly matched the preview responses on /, /demo, /pricing, /login, /owner, /onboarding and /dashboard/presence and all 80 files in dist/assets. Index SHA-256 was 744c5ab98ad6878e8dcca702009b2c238f6b4f18953fef74490bc697fea7998e. |
| API | A clean archive of the same commit started with workers against a disposable MongoDB 7 replica set. Health, revision, pricing and auth preflight passed for www, apex and the explicitly configured preview. An unrelated origin was denied browser access. Graceful stop passed. |
| Mobile integration | Exercised the identical frontend bundle in Chromium. A test-only browser route sent API requests exclusively to the isolated Express service. Passed signup, OTP via fake mail, buyer checkout, separate owner cancellation of a confirmation dialog then approval, dispatch, return, refund and inventory reconciliation. No browser write to the live service. |
| Repeatability | Passed isolated login, MFA, recovery, revocation, stale settings, role checks, subscription retry and callback simulation, stock/points races and a second 34-document synthetic restore with zero failures. |

The connected Render workspace had only the production service. It still ran dep-dcqglpvf3r2c73cdaetg at d528d5e. The bare domain and preview did not receive a login allow-origin response there. The preview is suitable for public page inspection only. Keep pending release checks above, including provider sandbox and paired staging, separate from the isolated branch tests. If preview capacity recurs, inspect the latest check for the exact head and the existing preview before retrying. Inventory stale preview resources and domain mappings with the AWS administrator before retiring anything. Deleting a Git branch is not a quota remedy.

## Repeatable release verification · 31 December 2026 IST

Rechecked main 05076e7, #30 8817224 and #33 e30dcce. All five Actions jobs and the Amplify PR check at e30dcce succeeded. The production Render workspace still has a single web service at d528d5e. Login preflight returned 204 for both domains but only www received the required origin header. A green preview does not establish account branch capacity. Keep the same branch. AWS quota, paired Render staging, real sandbox callbacks and physical-device sign-off remain open.

- Added a release fixture to launch CI. With the matching built client and GITHUB_SHA, it exercises seven SPA routes, health, site data and browser permissions for login and authenticated refresh. Only loopback and disposable MongoDB are used. It checks both branded origins, one configured preview and an unlisted origin. Local paired check passed. The hosted probe remains a separate required step.
- The build now falls back to git HEAD when deployment variables are absent. An archive without Git metadata still needs an injected SHA. Verify the tag served by the host. Never infer identity from a green check alone.
- Amplify PR previews and Vercel git branch aliases now stop API requests by default. Set VITE_PREVIEW_API_URL only to a verified, isolated Render service's exact HTTPS endpoint ending in /api. Configure that preview's exact origin on the isolated service. Do not add PR origins to production. Rebuild without this variable to drop the pairing. Production custom domains retain their existing target. Do not share credentials with any preview or assume an unrecognized preview alias is isolated.
