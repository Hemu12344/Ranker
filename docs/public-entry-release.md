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

## Deployment of the public homepage

[PR 34](https://github.com/Hemu12344/growbhaya/pull/34) shipped as b1b0535. Both growbhaya.com and www.growbhaya.com served the revision on 31 December at 12:48 IST. Seven routes on each domain, API health, public configuration and login and session preflights passed. The apex served the same nine HTML responses, 88 bundles and two images as the clean build. Render remained on 1fb7486 with the identical server tree. A second preview check was still pending after the verified preview passed. Account capacity remains unresolved.

## Local owner conversation

The next increment at e783c3b connects the existing chat and browser dictation components to the standard business profile. It applies to owners in pending registration who choose the local route with a supported language. The existing allowlisted guided setup retains priority. Direct setup, Growth, team and existing accounts retain their normal paths. No query parameter provides a role, plan, site builder, provider or publication permission.

1. Answer the shop name, city and offering in Hindi, Hinglish or English. Dictation is optional. The browser may use its speech service after a consent prompt. Typing works without this service. The standard flow does not call a paid text model, upload audio to Growbhaya or persist answers in browser storage.
2. Edit an earlier answer or change the suggested category and country. The category comes from local matching rules. Switch to Maps, detailed setup or another business type with previously submitted answers transferred to the form.
3. Confirm the private workspace profile. The same account session is required on the create and preference requests. If preference saving fails after a confirmed create, retry the preferences alone. If the create response is lost, check the dashboard before starting over. This guards the current page only. It does not provide server-side deduplication across devices or reloads.

Rollback by rebuilding with VITE_LOCAL_CONVERSATION=false. This restores the previous editable account setup after a local signup. The homepage and registration switches are independent. There is no backend configuration change or data migration.

### Acceptance checks

- Use disposable accounts and an isolated replica set. Verify email by synthetic inbox, exercise both mic consent responses with a simulated transcript, and inspect the resulting workspace. The approved category, city and name must match exactly one record and the dashboard URL must select that record.
- Cover a missing speech API, editing, switching languages, the full form, the 320 px review, changed sessions, a failed preference request and a lost create response. Verify that no profile writes occur before owner approval.
- Repeat the public release checks above on the exact candidate. Production checks remain read-only. Do not verify the account flow by writing customer data to production.

The next evidence needed is a real device walkthrough with each merchant category, including speech accuracy on a supported browser. Private launch still requires isolated staging. The manual fallback and parts of email verification remain in English.

### Local results on 31 December 2026

All 96 client, 300 server and 7 upgrade tests passed. Client lint passed. Both production dependency audits reported no known issues. Chromium passed 19 storefront and navigation scenarios and six adaptive entry scenarios, including the two new standard account checks. The separate loopback signup with Express, synthetic email and a temporary MongoDB replica set reached the correct dashboard and stored one approved business. The opt-out build restored the detailed setup.

The first local restore attempt used a different container name from the fixture. A retry on the same test database found a conflicting sample address. A fresh replica set with the expected name passed the entire launch suite, including 34 restored test documents and zero failures. Account isolation, signed test payments, AI budget limits, 20 simulated launches and private recovery passed. These checks used synthetic data. They do not verify live providers or real microphone accuracy.
