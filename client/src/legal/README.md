# Public legal and support pages

The public paths are /privacy, /terms, /data-deletion, /refund-policy and /contact. The shared registry is in content.js. App resolves these paths before the auth-loading and email-verification gates; Vercel's existing SPA rewrite supports direct visits. Landing and legal page footers share the same navigation.

## Before publishing

The copy is a product-practice draft, not legal approval. Review it against the production configuration, with the operator and appropriate legal reviewer. Confirm the actual operator name and address, a working support mailbox and handling process (including manual data deletion covering applicable models, related records and providers), retention rules, applicable consumer obligations and payment-processing timelines. Growbhaya is currently an independent, unregistered software project; do not invent registration details or use a private residential address without approval. A confirmed individual operator may be configured instead of a registered company name. The owner has selected no voluntary refunds for change of mind or unused access; this does not bar required payment corrections or statutory remedies. Review any new Meta integrations or other providers before submitting app review. There is no Meta deletion callback implemented by these pages; /data-deletion is an instructions URL, not a callback.

Set these public Vite build-time variables only once verified:
- VITE_SUPPORT_EMAIL: monitored business support mailbox (defaults to the existing siteConfig address, not a newly invented address).
- VITE_LEGAL_OPERATOR: actual legal operator name.
- VITE_LEGAL_ADDRESS: appropriate public business address.
- VITE_LEGAL_CONTACT_CONFIRMED=true: remove the preview notice once the above details and policy text have been confirmed. Do not set it before review.

No private credentials belong in VITE_ variables. Rebuild the frontend when these values or the text changes.

## Product checks

Content is based on the account/auth, Google login, workspace, public presence/lead, search and billing code, including Razorpay verification/refund webhook, not on hypothetical future WhatsApp Cloud API or domain purchasing functionality.
The contact links open a mail client; no ticket is submitted and no deletion or refund is performed by clicking a link.

Run `npm run test:legal` in client. Also run the existing build/lint and check all five direct URLs and footer links in the deployed preview, signed out and with an unverified account, at mobile and desktop widths and in both themes. Check that the verified support mailbox receives a test message before supplying URLs to external reviewers.
