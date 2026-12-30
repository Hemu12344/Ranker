# First local shop pilot

31 December 2026 IST · Opt-in development increment after [Phase 2 integration checks](phase-2-verification.md). Production remains on hold.

## Customer journey

1. A verified workspace owner with no existing business chooses the local route or asks for guidance. The sample dashboard is read-only. Existing website and portfolio choices hand off to the current detailed setup. The separate Growth and Advanced implementations remain on the [roadmap](adaptive-roadmap.md).
2. Select Hindi, Hinglish or English. In this India pilot, enter the name, town or city and what the business offers. A PIN alone is insufficient for the existing business model. Do not infer a city from a PIN or guess products, prices, tax or stock.
3. Review the facts and edit the category. With a configured setup provider, the owner can request categories and a short description. The assistant uses the existing setup budget. Nothing is sent to AI until the owner asks. Choosing suggested text is optional and the owner can edit it. Manual entry works without a key or quota.
4. Confirm the private profile. The existing website builder reuses it. Website publishing, activating commerce, taking payments, messaging and ordering a domain are separate operations. The dashboard links to existing website, enquiries, reach, content, reviews and growth tools. Eligible store owners can go directly to products and orders.
5. The owner can switch modes. Account, plan, usage, grants and business IDs remain shared. The new copy covers the local entry and action panel. Linked legacy tools retain their existing language coverage.

## Data and authorization

- The server evaluates SIMPLE_SETUP_WORKSPACES on the verified membership. The default is empty. Only an exact comma-separated workspace ID qualifies in production. The wildcard works exclusively with NODE_ENV=test. A disabled or old backend serves the existing flow. VITE_QUICK_SIGNUP controls how optional naming appears.
- Draft answers and category are stored on this browser under the authenticated user and workspace IDs. The draft stops being usable after seven days without edits. It is cleared on successful save or explicit discard. Browser data can be erased, so this offers same-device recovery only. Provider suggestions and unconfirmed description edits are transient.
- POST /api/experience/simple/confirm requires active plan, verified owner, strict input, explicit approval and an empty workspace. A transaction writes one Business, its owner's ExperiencePreference, a PlatformAudit event and one SimpleSetupReceipt keyed by workspace ID. Identical retries return the original ID. Changed input, another owner, existing shop or archived record cannot overwrite it. The receipt holds IDs and a digest. No new fields on existing businesses or changes to plan pricing are required.
- Roll out the server first on an isolated replica set. Confirm create permissions for the new receipt collection. Use a synthetic workspace ID and the existing sandbox configuration. Roll back by clearing the allowlist, restarting the API and refreshing the session. Keep receipts, business records, preferences and history. No bulk updates or destructive rollback.

## Evidence and next decisions

The baseline tests cover concurrency, denials, replay, recovery and flag-off behavior. The browser fixture covers language switching, preview, validation, reload, network failure, session changes, AI quota failure and approval, mode switching, mobile navigation and handoff to the builder. AI responses and mail are simulated. Exercise an approved provider sandbox separately.

For a new PR revision, use the latest GitHub check for that SHA. From a fresh checkout with matching Node 24 dependencies and build variables, run `npm run build` at the repository root. Run `python client/scripts/verify-amplify.py "$PREVIEW_ORIGIN"` on the exact Amplify URL after it reports ready. This read-only check verifies HTML, generated assets and the merchant image. It cannot verify Render or an authenticated workflow.

For the next research gate, observe the first independent kirana, salon and service owners on their own phones. Measure first private profile time, first published page time, help requests, abandoned questions and AI cost. Compare with current setup. Stop the pilot for duplicate records, unapproved changes, broken resume or cross-workspace data. Do not expand before resolving observed blockers. Voice and photo catalogue drafts, automatic website extraction, complete localization, cross-device recovery and managed launch have not been added in this batch.

### Local results on 31 December IST

- Node 24 locked installs, ESLint, default Vite build, quick signup build and Amplify root build passed. Both production dependency audits reported zero vulnerabilities.
- 342 automated tests passed with zero skipped (73 client, 262 server, 7 upgrade). The isolated account and billing fixtures passed, including concurrent first-shop submission, owner-only access, changed payload conflict, retry after mode switch and disabling the feature.
- Chromium and MongoDB verified signup, OTP via a simulated mailbox, language choice, reload, retry, one private shop, no public listing, mode switching and prefilled website builder. A separate store owner checked the Orders shortcut and approved a buyer order. Trial accounts did not see store-only shortcuts.
- Synthetic API browser checks verified the existing setup with the flag off and the 320 px opt-in assistant. A simulated provider quota refusal left manual entry usable. A successful draft needed explicit selection and confirmation. A changed session could not submit the previous workspace's draft.
