# Adaptive entry and landing review

31 December 2026 IST · [Candidate #33](https://github.com/Hemu12344/growbhaya/pull/33) · [Rollout sequence](launch-plan.md) · [Phase 2 controls](phase-2-verification.md)

## What a visitor can do

Choose a shop, an existing website or several clients. Change the language in place. Step through a merchant story, try three sample looks, see an illustrative visibility chart or inspect a sample client list. The public demo needs no account, microphone, site submission or AI provider. The walkthrough is a demonstration. The sample setting does not select a paid template, change an account, launch a scan or constitute approval. Existing product pages, pricing, operator content overrides, pause switches and navigation stay in place.

A route-specific registration link carries only a permitted starting choice and language into onboarding. A saved setup draft takes precedence. Only new eligible workspace owners take this path. A cached preference never grants a subscription or dashboard right.

| Choice | Minimum steps | Safety and recovery |
|---|---|---|
| Shop | Speak or type the name, city and offer. Check the suggested category and any accepted description. | User edits now survive a reload. The local dashboard grant and separate publishing approvals stay in force. Selecting a catalogue item moves focus directly to the callback form. The floating shortcut moves out of the way. Consent remains unchecked until the visitor decides. |
| Existing website | Enter a public HTTPS hostname. Choose to read it or fill in the business details manually. Review name, category, city, country and optional description. | A read does not verify ownership. The reader uses the existing bounded static crawler, public DNS checks with pinned address, robots policy and a homepage-only policy. It extracts candidate details from limited metadata and supported JSON-LD. Incomplete, restricted, dynamic or unusual sites may need manual input. No script execution or provider prompt. |
| Several clients | Start with one business. Its homepage is optional. | The same private review must be confirmed. No other businesses, invites, reports or access grants are created. Client portfolios and the separate Growth experience still need their own delivery and field testing. |

Public HTTPS homepages only for the guided import. Entering a bare domain adds HTTPS. Private literals, credentials, application links, paths, alternate ports, query strings and fragments are rejected. A manual profile saves the supplied domain as unverified text without connecting to the site. Reachability and DNS are checked at fetch time. The import uses an owner-triggered request with a 15-second target deadline, no background polling or paid model. Each eligible workspace gets up to **five imports per rolling hour**, shared across processes and users. Unsuccessful reads count. Manual entry and dashboard access do not consume this allowance. Never give the assistant ID or payment numbers.

## Isolation, data and rollback

1. VITE_ADAPTIVE_HOME=true builds the new homepage. Without this value the live host retains its existing landing page. Development and unpaired recognized PR previews show the new demo by default. Set false to restore the previous homepage. The demo can be tested separately from authenticated onboarding.
2. Keep SIMPLE_SETUP_WORKSPACES and ADAPTIVE_ENTRY_WORKSPACES empty until the isolated API is ready. Both flags must include the same explicit workspace ID to enable the new website and team paths. A wildcard works only in tests. Existing shops and local dashboard access decisions remain unchanged. Remove the second flag to fall back to full onboarding. Keep old features, stored profiles, preferences, receipts and audit entries.
3. No destructive migration or new index. The transaction reuses Business, ExperiencePreference, SimpleSetupReceipt and PlatformAudit. Existing website and team entries use the current detailed dashboard preference with medium or agency business type. A fresh role or entitlement is never granted. Replay of the original private confirmation returns the same business without resetting subsequent preferences. A changed payload or an existing business cannot overwrite it.
4. Local drafts use the existing account and workspace key with a seven-day limit. Website and team drafts add separate suffixes and restore for 24 hours from the last edit. These are device-local storage, not encrypted server backups. Expired records are ignored and removed on read. Use Clear draft on a shared phone. Confirmation clears the guided drafts. Never persist approval. A changed session cannot submit the previous draft.
5. Keep the production release on hold. Confirm a separate non-production API, database and exact preview origin. Never point the preview at live data. The release probe and browser fixture exercise local builds only. Review [head checks](https://github.com/Hemu12344/growbhaya/pull/33/checks) and verify the hosted revisions separately.

## Public landing comparison

Inspected the public pages at 390 and 1360 px on 31 December 2026. These are observations of the landing pages served at that time. No competitor access, speed, conversion or ranking benchmark is implied.

| Public page | What stood out | Growbhaya change or remaining test |
|---|---|---|
| [Growbhaya](https://www.growbhaya.com/) | General promise, trial link and a detailed sales dashboard for every visitor. | Offer a concrete job before registration. Keep the interactive dashboard below the first decision and label sample data. Measure wrong-path selections. |
| [GetCito](https://getcito.com/) | Changing AI engine names, an audit action, a visual walkthrough and a human review message. | Let the visitor control three illustrated steps. Show exactly where the merchant reviews a page. No provider claims or automated changes. |
| [Wix](https://www.wix.com/ai-website-builder) | The prompt sits close to the resulting website example. | A spoken-style pottery brief leads to a visual sample with three selectable looks. Test whether visitors understand the difference between a sample and a saved site. |
| [Shopify](https://www.shopify.com/) | Merchant imagery and direct paths to start a store or use an assistant. | Merchant photo for a local shop. Separate discovery chart and client examples for other needs. No autoplay or video download required. |
| [Semrush](https://www.semrush.com/) | An initial website input invites action. | Existing-site owners can start with a URL after registration. Reads require permission and a workspace budget. |
| [Ahrefs](https://ahrefs.com/) | The headline connects search and AI answers. | Show a concrete local search phrase with clearly illustrative mentions. Report actual provider evidence only in authenticated tools. |

## Verification and remaining gates

Local Node 24 passed **391 tests** with zero skipped or failed (92 client, 292 server, 7 upgrade). ESLint, default and quick signup builds, and both runtime audits passed. The mobile storefront suite produced 19 passes and the new entry suite produced three scenario groups. They cover the three languages and paths, 320–1360 px entry views, 1440 px storefront, signup intent, preview opt-in, invalid address, retry, correction, session change and agency setup without a site. The preview isolation check served the candidate bundle at a simulated PR origin and saw no outgoing API calls or credential forms.

A second Chromium suite ran the website and team manual paths against real loopback Express and MongoDB with private synthetic accounts. Both retained trial status, saved one business and one scoped approval each, cleared browser drafts and opened the correct dashboard. Controlled HTML tested the parser. Provider and public-site import results were simulated. Twenty simultaneous budget reservations admitted exactly five. Concurrent duplicate approvals created one record. Account, MFA, workspace, billing callback, refund and replay checks passed. Restore recovered 34 synthetic documents in a separate DB with zero failures.

The first combined mobile run exposed a moving consent target after catalogue selection. The fix transfers focus without animated scrolling, hides the sticky action while the form has focus and tests the chosen product plus consent before and after the click. The full clean-archive rerun at d4147ea passed signup, test OTP, local OCR, mock quote, publication and unpublish, consented enquiry, mobile delivery estimate and withdrawal, COD, stock contention, rewards, returns, refunds and reconciliation.

Pending work includes AWS account-level quota and preview ownership, paired Render staging, both live domain preflights, sandbox provider callbacks, external Google identity and email, customer-site trials with permission and real devices. No sign-off on merchant time, conversion, plan margins or production readiness. The next gate remains three unaided participants selecting the right route, followed by the grocery, salon and service pilot. Avoid live purchases, charges, DNS changes, sensitive identity collection and production rollout.
