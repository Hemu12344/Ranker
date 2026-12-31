# Assisted signup and the managed hosting boundary

## Customer journey

Choose हिन्दी, Hinglish or English. Next choose a new business or local shop, an existing website or a team. With manual signup the assistant asks for a name, email and password one at a time. Google skips those fields. The customer can switch between हिन्दी, Hinglish and English without retyping accepted answers. Only the selected journey and language are carried in the URL. Browsers with speech recognition can suggest a journey after permission. A person confirms it. A number, OTP or document never belongs in a voice prompt.

| Customer | Account | First useful result | Permission boundary |
| --- | --- | --- | --- |
| Local shop | No login for the preview. Google or email to create an account. With dual checks enabled, confirm the mobile before creating an account, then confirm the inbox. | Give a name, city and offer by voice or text. Compare three layouts, pick products, photos, booking or orders, then confirm the private profile. The site assistant starts with the chosen design. | Advanced access starts locked. Store, gallery and booking preferences cannot increase plan limits. Hosting is blocked pending all three checks and owner review. |
| Existing website | Google or email, inbox code, then SMS when enabled | Review one website URL and confirm the business in the guided workspace. | The URL provides context only. Ownership and change approval remain separate. |
| Agency or multi-location team | Google or email, inbox code, then SMS when enabled | Start with the first client or business in the guided workspace. | The chosen journey grants no role, platform access or access to another tenant. |

## What runs

- Public builds start with language selection. Set `VITE_ASSISTED_SIGNUP=false` to restore the original forms. Keep `VITE_MOBILE_SIGNUP_PILOT` unset on public builds. Only the isolated mobile build uses this separate switch. The client keeps the original forms and invite flow. Phone and code inputs stay in memory, masked on the confirmation step. A suggested intent does not submit anything. Existing professional email and Google prompts, verification, retries and MFA use the selected language. Third-party dialogs and browser permission messages may use the device language.
- The legacy mobile-only synthetic adapter requires a test process, a dedicated secret, test-only Simple enrollment and an injected outbox. No code is returned in auth responses. A six-digit code lasts five minutes, allows five attempts and is single use. Resend cooldown is 60 seconds. Daily limits are five per destination and 50 in total. All sends share the existing IP limit. The private test fixture has a loopback-only mailbox and an isolated database. Never mount that mailbox on a public server.
- The existing unique email index is unchanged. Pilot identities use a non-address internal key, a random password, a separate phone verification timestamp and a server-owned mapping scoped to one active owner and workspace. They cannot use email recovery. The original email verification flag stays false. Challenge, mapping and quota records use keyed digests. Account creation, workspace, first session grant and audit are transactional. A returning MFA user must still complete the existing second factor.
- New email and Google accounts with a validated signup choice receive immutable, optional workspace fields `guidedStart` and `guidedLanguage`. Older accounts, invites, Google linking and neutral signup remain compatible. Enrollment only affects setup. It cannot grant credits, provider capabilities, subscription changes, ownership or roles. With `GUIDED_REGISTRATION=false` new guided requests fail closed. Turn off the client rollout first. Previously enrolled shops keep their protections.
- Guest answers remain in React state. Continuing with a reviewed design authorizes a 30-minute session-storage handoff to a newly created local workspace in the current tab. Only the signed-in owner and workspace key can read the preview. The app discards it on mismatched access, expiry at read, logout, editing or confirmation. Existing per-owner device drafts resume after edits. A second, explicit confirmation writes the private business. The optional design name only chooses among available templates. No private answers go into a signup request or URL.
- A complete six-digit code starts one verification. Browser WebOTP runs on the SMS step with user permission and an origin-bound message. Manually entering the code cancels listening. Browser refusal, timeout and unsupported platforms keep keyboard input available. Email uses OS suggestions, paste or typing. It never reads mail. A localized four-scene example cycles independently of the form. Reduced motion, data saver and offscreen states suppress movement.
- New guided local workspaces and mobile workspaces always require managed hosting checks. All local offers in the running mobile test pilot also require checks. `MANAGED_VERIFICATION_WORKSPACES` can put existing local shops under the same hold by exact workspace ID. Existing published content is untouched. An old declaration, the registration OTP and a client boolean are insufficient. Private editing and removal remain available. A mock can provide unexpired evidence scoped to the same workspace, business, business name and owner in the isolated test process only. No production approval adapter exists in this release. Never collect an Aadhaar number, OTP, photo or copy in chat.
- The annual sandbox launch estimate is separate from the SaaS subscription. It shows the pre-tax monthly equivalent of the included hosting line. It does not start a subscription, buy a domain, debit a customer or schedule a renewal.

## Separate inbox and phone checks

- New Google and invitation registrations also require a Growbhaya email code by default. The existing identity provider assertion remains intact. The server records the inbox code separately. Setting `SIGNUP_EMAIL_OTP=false` restores the earlier enrollment policy for future Google and invite registrations when SMS enrollment is off. Manual signups always require a verified address. Previously registered accounts keep their current access by default.
- `OTP_ENROLLMENT=off` keeps live SMS off. After the [India release checks](india-sms-setup.md), `new` adds a required SMS code to every new account, including deferred choice and invitations. A later, separately scheduled `all` also challenges existing ordinary customers on authenticated access. Keep operator accounts on their own access and MFA policy. No existing user, password or plan is overwritten.
- A local owner starts with an Indian mobile. The first code creates only a ten-minute, single-use receipt. Keep it in memory, outside URLs and browser storage. Mongo stores its digest and consumes it atomically with signup. An expired receipt requires another check. Google or manual registration and an email code follow. A guest can still explore a private design before account creation.
- Professional and invited customers get the inbox code first. The second challenge is bound to the signed-in account, workspace, session version and origin. The server blocks work until the required steps finish, rotates session versions, and records a mobile verification event. The date records possession at signup. We do not store the original number in the account or use it to recover an account, log in later or identify a unique person.
- Only new optional user fields and expiring challenge data are added. Roll back enrollment to `off` first. Keep the transport available to complete already required checks unless an emergency stop is necessary. Changing an enrollment flag cannot unlock a dual-enrolled account. Rehearse recovery before widening enrollment.

## Repeatable acceptance

Use a disposable loopback MongoDB 7 replica set named `rs0`, Node 24, Python Playwright and Chromium. Run from the repository root on a development machine with dependencies installed.

```sh
(cd client && VITE_API_URL=/api npm run build)
(cd server && NODE_ENV=test node scripts/guided-registration.mjs)
(cd server && NODE_ENV=test node scripts/dual-registration.mjs)
(cd client && VITE_API_URL=/api VITE_ASSISTED_SIGNUP=true VITE_MOBILE_SIGNUP_PILOT=true npm run build)
(cd server && NODE_ENV=test node scripts/mobile-signup-pilot.mjs --browser)
```

The fixture uses synthetic numbers and code delivery, a simulated mic and a fake mailbox. It checks OTP expiry, retry, concurrency, purpose, budgets, returning owners, approval, workspace mismatch, missing evidence and private setup. It creates and drops a fresh random test database. Use the normal CI suites again with the client flag unset. Roll back by disabling new guided enrollment on the client, then on the server. Retain the server verification and access enforcement for existing managed owners. Do not delete identities or remove a verification hold as a rollback.

## Remaining release gates

1. Complete [India SMS setup](india-sms-setup.md) with an approved provider, sender and templates. Review consent, language, delivery, number reassignment, MFA, recovery and cost alerts. Use a reviewed limited rollout and test with authorized recipients. Account recovery and unique identity migration must be rehearsed before real enrollment.
2. Confirm legal and provider eligibility for the requested Udyam, Aadhaar and GST policy. Treat it as a Growbhaya launch policy. Use a consent-based verification provider and retain only scoped, expiring proof. Recheck revocations and binding to the approved version and domain immediately before production activation. No manual waiver.
3. Implement separate monthly and annual hosting contracts with tax, renewal date, cancellation, budget, idempotent sandbox payment and rollback. Show the full combined price before the owner decides.
4. After domain ownership and hosting are confirmed, attach search and AI visibility to the canonical URL. Require a page-level change preview, explicit permission on the exact version, audit and revert before writing any SEO or GEO changes. Measure enquiries and conversions. No automatic code edits are enabled by signup.
5. Verify real device access, supported voice engines and end-to-end staging with the exact paired frontend and backend revisions. Keep production OTP and managed activation off until these gates pass.


## Development evidence · 31 December 2026

- Local unit checks passed for 106 frontend cases, 303 backend cases and seven upgrade checks. Lint passed and runtime dependency audits reported zero known vulnerabilities.
- Built with the assistant enabled and disabled. The isolated pilot passed synthetic OTP races, expiry, retry limits, failed delivery, budget exhaustion, account reuse, advanced access denial, private profile replay, simulated hosting denial before a lease, incomplete proofs, cross-workspace and stale proofs, exact owner approval and audit.
- Chromium exercised 320 px, 390 px and desktop viewports. The Hindi shop path included a simulated spoken answer, confirmation, Devanagari phone digits, changing languages, a rejected code, a successful retry and a saved private profile. The professional site path used a synthetic email inbox and reached Hindi URL entry. Team selection routed to professional registration. No provider received an OTP request and there were no live payments, domain purchases or identity checks.
- The initial API regression run caught a projection change in the shared page lookup. The original projection is restored. Only the private verification adapter reads the extra name. All 47 campaign tests passed after the fix.

## Guided public release checks · 31 December 2026

- The public build now separates the assistant from mobile transport. Users may choose a guided path or defer the choice. The isolated phone build uses both test switches. The rollback build with the assistant off also compiled.
- Local automated checks passed for 114 frontend tests, 308 backend tests and seven upgrade tests. Lint and production dependency audits passed. Both audits reported zero known runtime vulnerabilities.
- Chromium with an isolated replica set and synthetic mailbox verified registration for three new owners without workspace pilot access. The shop flow exercised microphone refusal and acceptance, a switch to Hinglish, three templates, account-scoped review after reload, a selected design in the site assistant, owner approval and private saving. The API refused publishing with missing evidence, changing to Advanced without approval and using the professional confirmation route for a local workspace.
- The isolated mobile pilot verified browser-delivered synthetic WebOTP, single automatic verification, retry after a wrong code and navigation. The email flow verified a moving example with partial input preserved, automatic submission and reduced-motion behavior. Existing adaptive, mobile storefront and cash-order fixtures passed. The AWS validator was tested with an in-memory client only.
- Pending external work includes approved DLT registration, AWS account validation and real-device delivery, government verification providers and separately contracted hosting. No live phone delivery, document checks, domain leases, new charges or automatic SEO changes are activated by this release. See the pull request checks for the hosted build and CI evidence.

## Language-first registration and two-code checks · 31 December 2026

Local verification used 114 frontend, 310 backend and seven upgrade tests. Lint passed and the two production dependency audits found no known vulnerabilities. The account recovery and MFA fixture, private shop preview, cash-order lifecycle and mobile-only pilot also passed.

The dual-registration fixture used a loopback replica set with synthetic Google assertions, inbox and SMS. It exercised a Hindi local signup with WebOTP, a Hinglish Google website signup and an English team signup. Each reached its guided workspace only after both codes. Additional cases covered an invitation, a deferred choice, missing transport, replay, racing account creation, expiry, cross-account and cross-purpose rejection, and invalidation of old sessions. With SMS off, a new Google account still required an email code. The fixture keeps API and browser tests in separate processes with unchanged production limits.

Production SMS remains off pending DLT and provider approval, approved limits and handset checks. The repository contains the adapter and deployment controls. No live SMS, business identity verification or payment was used in these checks. Hosted CI and deployment evidence belong to the pull request and release logs.
