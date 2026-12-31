# Grocery pilot

Start with a synthetic Growth store on an isolated MongoDB replica set. Keep real payments and external messaging disabled.

## Merchant workflow

1. Publish a store using manual orders and add at least one active SKU. In **Offers & delivery**, set the default delivery fee, PIN list and optional zones. A blank PIN list accepts any six-digit PIN only when no zones exist. Each PIN belongs to one area. The free-delivery threshold uses the product subtotal before discounts.
2. The owner can explicitly enable cash on delivery or pay at pickup in an approved pilot workspace. Delivery pricing must be enabled for COD, even for free delivery. Windows are requests. The merchant confirms availability.
3. Confirm an order before assigning delivery. For an externally booked courier, enter the carrier, AWB and HTTPS tracking link before dispatch. For cash orders, mark the order ready for pickup or out for delivery, then confirm the full amount collected. A failed delivery can be cancelled after receiving the goods back and deciding whether to restock.
4. The owner records courier remittance separately. Net remittance plus fees must equal cash collected. A mismatch remains open until corrected. This records a statement and never transfers funds.
5. Buyers can track with their order reference and original phone number. One return request per order can specify item quantities. Partial refunds exclude delivery and prorate product discounts. Same-SKU exchanges deduct replacement stock on receipt. Confirm the physical handover before closing. Record cash already refunded as owner. Gateway refunds still require provider reconciliation.
6. For GST drafts, save seller information and product HSN/SAC and rates **before checkout**. The first owner download fixes the destination state and draft number. A credit draft requires a closed return and the original draft. Drafts and exports require accounting review. They do not issue statutory documents.
7. Signed-in buyers opt in at checkout. Whole points earn on net product value for fulfilled, paid orders. One point saves INR 1. Redemption must leave at least INR 1 payable. A return holds earnings, any refund removes earnings, and a full refund or cancellation restores redeemed points. A negative balance can occur if earned points were spent before a return. Cart reminders run on the same device only.

## Reproduce verification

Use Node 24, Python with Playwright, Chromium and a disposable MongoDB replica set named rs0 on loopback. Install dependencies with npm ci in client and server. From client, run `VITE_API_URL=/api VITE_QUICK_SIGNUP=true npm run build`. From server, run `NODE_ENV=test node scripts/cash-pilot.mjs`. The harness serves the built client locally and creates and removes its own randomly named test database. The buyer uses a 360px browser. The owner reviews and confirms the order at 390px. Additional operations use authenticated API calls. The signup test uses a synthetic mailbox. No gateway or courier is contacted.

The launch-readiness workflow also exercises the existing backup and restore fixture and mocked browser coverage. Before enabling customer traffic, verify the deployed frontend and backend revisions, owner screens, payment sandbox and provider callbacks on staging. Do not use live customer data in fixtures.

## Rollout

Stage the backend first. Keep STORE_CASH_REWARDS_WORKSPACES empty until both builds are verified. Add only approved workspace IDs, separated by commas. An owner must then confirm the cash options and rewards. Pricing and its audit record commit together. Existing manual orders retain their original payment state. To pause new cash orders and points usage, remove the workspace from this list and restart the service. Saved settings and balances remain. Review the saved policy before re-enabling it. Keep the upgraded backend available to service outstanding orders. Do not downgrade the order handler with outstanding cash orders or new website layout fields.

## Business registration and website access

- Set GOOGLE_PLACES_API_KEY on the server with Places API (New) enabled and restricted. Check billing, Google Maps attribution and data retention terms before rollout. Merchants can enter details manually. A public listing only suggests branch details.
- Account creation, business setup and private drafts require no GSTIN or declaration. Production verification is disconnected. Tests inject a fake transport. Credentials alone cannot activate a provider. Seller tax settings remain a separate, optional owner workflow for review drafts.
- Only in NODE_ENV=test, REGISTRATION_TEST_WORKSPACES can select disposable workspaces to exercise owner declarations before publication. An active matching record or explicit unregistered declaration satisfies this test gate. The declaration is unverified. Registered owners can keep a draft without making a false declaration. No new check applies to existing production sites.
- Optional Shiprocket tracking uses SHIPROCKET_TOKEN, SHIPROCKET_WORKSPACE_ID and SHIPROCKET_BUSINESS_ID for one merchant. Refresh credentials before expiry. Only an exact AWB match can show carrier status. Booking and fulfillment updates remain manual.
