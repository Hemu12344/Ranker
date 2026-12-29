# Growbhaya roadmap — commerce and AI website builder

## Phase 2 — Commerce platform (Shopify / Dukaan competitive scope)
Build on the existing merchant-owned Razorpay integration, catalogue, cart, order tracking and tenant-scoped inventory.

- Product variants: separate SKU, price, stock, selected option and immutable order snapshot. Legacy products remain valid without variant fields.
- Inventory and bulk catalogue: stock alerts, inventory history, import/export and safe concurrent updates.
- Coupons: merchant-scoped codes, eligibility, limits, expiry and transactional redemption; server-calculated totals and reconciled payment amounts.
- Customer accounts: optional merchant-scoped buyer account, verified identity, addresses, order history and customer consent.
- GST invoices: seller-configured tax and registration details, item tax/discount allocation, immutable invoice snapshots and numbering; validate requirements before enabling production issuance.
- Returns: request, eligibility, merchant approval, refund reconciliation, and restock only after receipt; distinguish cancellation from return.
- Shipping: delivery zones, PIN-code coverage, fees, estimated delivery, tracking and pickup; introduce courier integration only with merchant authorization.
- Loyalty: merchant-owned points ledger, earning/redeeming rules, reversals and customer opt-in.

Launch criteria: sandbox checkout, pricing and stock reconcile for variants, discounts, shipping, cancellations and returns; mobile end-to-end tests and tenant isolation pass. Never enable real payments from a test merchant.

## Phase 3 — AI website creation (Wix competitive scope)
Advanced AI generation, visual block editor with previews, industry-specific templates, draft/version rollback, custom domains and SSL ownership checks, premium responsive design and localization. Integrate Phase 2 commerce without duplicating its inventory or payment logic.

## Budget and rollout
Start with the existing AWS Amplify and Render services. Meter external API usage and review recurring cost before purchasing paid integrations. Prioritize a complete pilot flow over feature count. Avoid copying proprietary competitor interfaces or templates; use original Growbhaya design.
