# Assisted signup and the managed hosting boundary

## Customer journey

The first question is a choice between opening a shop online, growing an existing website and managing multiple businesses. The customer can switch between हिन्दी, Hinglish and English without retyping accepted answers. Only the selected journey and language are carried in the URL. Browsers with speech recognition can suggest a journey after permission. A person confirms it. A number, OTP or document never belongs in a voice prompt.

| Customer | Account | First useful result | Permission boundary |
| --- | --- | --- | --- |
| Local shop | Mobile code in the isolated pilot, optional existing email flow | Give a name, city and offer by voice or text. Pick products, photos, booking or orders. Check the category, approve a private profile, then choose a design in the existing site assistant. | Advanced access starts locked. Store, gallery and booking preferences cannot increase plan limits. Hosting is blocked pending all three checks and owner review. |
| Existing website | Google or verified email | Review one website URL and confirm the business in the existing adaptive onboarding cohort. | The URL provides context only. Ownership and change approval remain separate. |
| Agency or multi-location team | Google or verified email | Start with the first client or business in the existing adaptive onboarding cohort. | The chosen journey grants no role, platform access or access to another tenant. |

## What runs

- The client switch is `VITE_ASSISTED_SIGNUP=true`. Leave it unset on public builds until a real delivery service is approved. The client keeps the original forms and invite flow. Phone and code inputs stay in memory, masked on the confirmation step. A suggested intent does not submit anything. Existing professional email and Google prompts, verification, retries and MFA use the selected language. Third-party dialogs and browser permission messages may use the device language.
- The synthetic phone adapter requires a test process, a dedicated secret, test-only Simple enrollment and an injected outbox. No code is returned in auth responses. A six-digit code lasts five minutes, allows five attempts and is single use. Resend cooldown is 60 seconds. Daily limits are five per destination and 50 in total. All sends share the existing IP limit. The private test fixture has a loopback-only mailbox and an isolated database. Never mount that mailbox on a public server.
- The existing unique email index is unchanged. Pilot identities use a non-address internal key, a random password, a separate phone verification timestamp and a server-owned mapping scoped to one active owner and workspace. They cannot use email recovery. The original email verification flag stays false. Challenge, mapping and quota records use keyed digests. Account creation, workspace, first session grant and audit are transactional. A returning MFA user must still complete the existing second factor.
- The mobile workspace always requires managed hosting checks. All local offers in the running mobile test pilot also require checks. `MANAGED_VERIFICATION_WORKSPACES` can put existing local shops under the same hold by exact workspace ID. Existing published content is untouched. An old declaration, the registration OTP and a client boolean are insufficient. Private editing and removal remain available. A mock can provide unexpired evidence scoped to the same workspace, business, business name and owner in the isolated test process only. No production approval adapter exists in this release. Never collect an Aadhaar number, OTP, photo or copy in chat.
- The annual sandbox launch estimate is separate from the SaaS subscription. It shows the pre-tax monthly equivalent of the included hosting line. It does not start a subscription, buy a domain, debit a customer or schedule a renewal.

## Repeatable acceptance

Use a disposable loopback MongoDB 7 replica set named `rs0`, Node 24, Python Playwright and Chromium. Run from the repository root on a development machine with dependencies installed.

```sh
(cd client && VITE_API_URL=/api VITE_ASSISTED_SIGNUP=true npm run build)
(cd server && NODE_ENV=test node scripts/mobile-signup-pilot.mjs --browser)
```

The fixture uses synthetic numbers and code delivery, a simulated mic and a fake mailbox. It checks OTP expiry, retry, concurrency, purpose, budgets, returning owners, approval, workspace mismatch, missing evidence and private setup. It creates and drops a fresh random test database. Use the normal CI suites again with the client flag unset. Roll back by restoring the previous client build and disabling pilot issuance. Do not delete identities or remove a verification hold as a rollback.

## Remaining release gates

1. Select an approved Indian messaging provider, sender and templates. Review consent, language, delivery, number reassignment, MFA, recovery and cost alerts. Replace the private fixture boundary with a reviewed limited rollout and test with authorized recipients. Account recovery and unique identity migration must be rehearsed before real enrollment.
2. Confirm legal and provider eligibility for the requested Udyam, Aadhaar and GST policy. Treat it as a Growbhaya launch policy. Use a consent-based verification provider and retain only scoped, expiring proof. Recheck revocations and binding to the approved version and domain immediately before production activation. No manual waiver.
3. Implement separate monthly and annual hosting contracts with tax, renewal date, cancellation, budget, idempotent sandbox payment and rollback. Show the full combined price before the owner decides.
4. After domain ownership and hosting are confirmed, attach search and AI visibility to the canonical URL. Require a page-level change preview, explicit permission on the exact version, audit and revert before writing any SEO or GEO changes. Measure enquiries and conversions. No automatic code edits are enabled by signup.
5. Verify real device access, supported voice engines and end-to-end staging with the exact paired frontend and backend revisions. Keep production OTP and managed activation off until these gates pass.


## Development evidence · 31 December 2026

- Local unit checks passed for 106 frontend cases, 303 backend cases and seven upgrade checks. Lint passed and runtime dependency audits reported zero known vulnerabilities.
- Built with the assistant enabled and disabled. The isolated pilot passed synthetic OTP races, expiry, retry limits, failed delivery, budget exhaustion, account reuse, advanced access denial, private profile replay, simulated hosting denial before a lease, incomplete proofs, cross-workspace and stale proofs, exact owner approval and audit.
- Chromium exercised 320 px, 390 px and desktop viewports. The Hindi shop path included a simulated spoken answer, confirmation, Devanagari phone digits, changing languages, a rejected code, a successful retry and a saved private profile. The professional site path used a synthetic email inbox and reached Hindi URL entry. Team selection routed to professional registration. No provider received an OTP request and there were no live payments, domain purchases or identity checks.
- The initial API regression run caught a projection change in the shared page lookup. The original projection is restored. Only the private verification adapter reads the extra name. All 47 campaign tests passed after the fix.
