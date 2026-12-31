# Public homepage and registration · 31 December 2026

Scope of this increment is the public homepage, account form and editable onboarding defaults. The previous production revision 1fb7486 was verified on both Growbhaya domains and Render following the merge of PR 33. The bare domain and www both passed public route, revision and login and session preflight checks. The PR 33 URL was retired after merge. No staging service or AWS account quota change was established by those checks.

## What changes

- The homepage now starts with a local merchant example. Visitors can switch to a website or agency example, change languages and review three storefront designs without an account, a scan or a provider call. The products, prices and metrics are illustrative. Styles are preview choices only. The authenticated builder still checks the merchant's plan, category and approval.
- The header, hero and footer registration links convey the same validated intent and language. No arbitrary campaign, role, secret or plan field is forwarded. Returning through the guided signup link preserves those choices. Switching between registration and sign-in clears the password. The optional workspace name is collapsed by default.
- Local, website and team registration have distinct introductions. Hindi, Hinglish and English cover the guided signup labels and core validation. Third-party account prompts, some errors and portions of the subsequent workspace still use English. An explicitly disabled Google option stays out of the way. Temporary failures still offer recovery.
- New owners on the standard path may review and change the suggested business type, language and goal. Existing guided drafts, access checks and workspace allowlists retain priority. Changing a public link cannot grant access. No backend, plans, database, DNS, secrets, paid models or merchant publication settings change.

## Validation and release

Code at 2e02442 passed 96 client tests, 300 server tests and 7 upgrade tests. Client lint passed. Both runtime dependency audits reported zero known vulnerabilities. All server fixtures and the browser checks against Express passed with a local replica set and synthetic accounts. A synthetic restore recovered 34 documents with no failures.

All 19 storefront and navigation checks and 4 adaptive-entry scenarios passed. A development-mode run lost a design control during interaction. The production bundle completed the full adaptive flow twice, including design changes, return navigation and Hindi and Hinglish forms. Additional checks covered a paused signup, custom public copy, a non-enrolled owner and both rollback switches. No buyer or seller account is required to smoke-test the public pages.

Require the core checks, both dependency jobs and both browser jobs for the exact PR head. Confirm a usable AWS preview serves that revision with sign-in disabled and verify GitHub merge requirements before merging. If the provider reports competing preview attempts, inspect each record and retain the AWS incident. This public-only release does not enable the paired merchant pilot. The [commercial pilot gates](three-week-launch.md) remain separate.

After merge, run the read-only release check on both hosts with the new full Git SHA. Confirm Render readiness and client identity. Verify language, design changes and the signup link without submitting any real information.

## Rollback

Rebuild with VITE_ADAPTIVE_HOME=false to select the previous public homepage. VITE_QUICK_SIGNUP=false opens the optional field by default. Unset values now enable both improvements. For a complete UI reversal use the prior verified frontend or a tested revert. Retain unrelated main changes. No data migration or entitlement rollback is needed.

Remaining work includes real merchant walkthroughs, completing localization of account recovery and existing setup screens, an isolated Render pilot and resolution of the AWS preview capacity incident. Keep live provider enrollment and checkout out of this increment.
