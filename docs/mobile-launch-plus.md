# Mobile building and order pilot

The isolated preview uses labelled sample designs. It cannot call a paid model, ship a parcel or collect money. Keep production and the shared preview isolated from any later provider pilot.

## Reviewing a design

From the private gate, open the store or website exercise. Describe the business and choose **Open test designs**. Compare six proposals. Open a design, change a layout, symbol, typography, button shape and colour. Use undo and redo. On a website move a section. Inspect the phone and desktop, choose one and review the draft. Save, refresh and check the selection. No real store is published. The symbols are optional geometric marks, without trademark or exclusivity claims.

A paid model proposes six constrained visual directions per successful batch, including the order of supported sections. A selected direction is rendered by our components using reviewed library art or an owner photo. It does not generate original photography or arbitrary executable code. A different theme can use the same source photo. There is no promise of uniqueness across unrelated customers. Benchmark distinctness, brief fidelity, time to first draft and owner approval with real customers before making comparative claims.

## Optional design inbox

In a separately authorized metered deployment configure the existing AI spend, exact model, workspace, plan and feature allowlists. Set AI_THEME_JOBS=true and provide AI_THEME_JOB_KEY as 32 independent random bytes encoded in hexadecimal. Use the same secret across workers, separate from auth. Ensure indexes can be created. Do not rotate until jobs and their 24-hour results expire. Disable submissions before draining a retiring pool. The provider quota is coordinated by the shared database. Set AI_THEME_RPM and AI_THEME_CONCURRENCY below the account limits. Default limits are 60 starts per minute and six concurrent provider calls.

The requesting owner explicitly approves background processing. Reopen with the same account, language, brief and product list. Check the private inbox before requesting another batch. The queue validates current access before dispatch. It removes the encrypted input when dispatch starts. A stale running claim goes to review, never automatic redispatch. An operation in review needs reconciliation against the spend ledger and provider dashboard. Waiting work times out after 15 minutes. Results become inaccessible after 24 hours. Physical removal depends on MongoDB TTL. Exclude inbox contents from logging and review backup retention.

## Parcel and cart controls

The buyer account can save a separate seven-day basket with product IDs, quantities and a comparison price. Only available lines at matching current prices can be restored into the local checkout. Changes require confirmation before replacing either copy. The server rechecks stock, prices and checkout rules. A saved copy remains until deleted or expired. It does not reserve stock or authorize a purchase.

In an approved merchant deployment only, configure SHIPROCKET_TOKEN, SHIPROCKET_WORKSPACE_ID, SHIPROCKET_BUSINESS_ID, SHIPROCKET_PICKUP, SHIPROCKET_DOCUMENT_HOSTS (exact approved PDF hosts, comma separated), and SHIPROCKET_BOOKING=approved. Leave booking disabled pending real account validation. Only a matching owner may book eligible unpaid cash or verified prepaid domestic INR orders below ₹50,000 with the same billing and delivery address and no rewards redemption or refund. Verify actual rates and wallet in Shiprocket before choosing an ID. The wallet charge, pickup and sharing buyer data have real effects. The owner must confirm each step. A label link is transient. Printed labels contain personal information.

For a timeout do not retry. Look up the GB order reference in the carrier portal and compare shipment, address, amount and wallet. If the shipment must be cancelled, cancel it there first. After a stalled request wait at least 90 seconds. Use **Verify carrier cancellation** with the carrier order ID. The application performs a read and releases only after a matching cancellation, before dispatch. Handle delivery manually after release. Never assume a wallet reversal. Escalate unresolved orders, missing provider records and returns to support. Do not edit the lock in a live database.

## Evidence

Run the following in server with NODE_ENV=test against the disposable loopback MongoDB replica set rs0. Each script uses a separate disposable database.

- node scripts/theme-load-fixture.mjs --background
- node scripts/parcel-fixture.mjs
- node scripts/basket-fixture.mjs

Only the first simulates 100 distinct accounts. The synthetic model does not measure live latency, paid output quality or provider capacity. The parcel transport simulates success, lost responses and mismatched records. No real carrier contract has been verified.
