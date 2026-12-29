# Growbhaya production hardening — release gate

Baseline: Commerce V3 (0fc0565f0fe0777eb679cbe3145c128e5af069bf), 43 frontend / 217 backend tests.
This is a controlled pilot, not proof of enterprise capacity. Do not use a real customer or real money for checks.

## Release checks
- CI must pass frontend lint, build, all tests, backend tests and dependency review. Record exact commit and deploy IDs. Dependency audit: run `npm audit --omit=dev --audit-level=high` in both client and server after `npm ci`; investigate any findings, including audit service failures. Do not use force-fix without compatibility review.
- Check `GET /api/health` (readiness / Mongo driver connected state), `GET /api/health/live` (process alive), and `GET /api/health/ready`. A disconnected database gives 503 on readiness; optional models/payment/messaging do not block it.
- Check login, authentication recovery, MFA, workspace switch, Simple/Advanced onboarding, permission-denied screens, and stale requests. Test isolation with two synthetic merchants and a viewer, including access to public catalogue/order lookup and private analytics.
- On test merchants only, exercise cart, pickup/delivery, order and feedback; exercise seller-owned sandbox checkout separately, including retry, repeated webhook and reconciliation. Never enable production payment in a test, use live credentials, or send real messages.
- Verify public profile, shop, cart and tracking paths; route refresh and deployment chunk recovery. Verify 360, 390, 768 and desktop widths; browser storage/cookie restrictions and slow network. Check no unintended horizontal overflow.
- Separate staging database and credentials are required before load testing or checkout writes; mock AI/messaging/payment providers. Do not stress production. Start at 5 clients, increase to 10/25/50 only when previous run remains healthy; collect p50/p95, throughput, error rates and DB usage. No customer capacity claim without measurements.
- Verify backups, restoration in an isolated database, monitoring/alerts, quota enforcement, and owner-reviewed rollback procedure. Never restore over the live database as a test.
- Record observed evidence, failures, critical blockers, and owner approvals before enabling paid rollout. Do not label tests as end-to-end when they use mocked dependencies.

## Rollback
Frontend and backend auto-deploy separately. Record the last known compatible commit pair; if a regression is detected, use GitHub revert after reviewing database compatibility rather than force-pushing main. Verify both deploys and smoke checks. Avoid irreversible database changes without a backup and explicit rollout plan.

## First audit findings (2026-12-30 IST)
- Frontend production dependency audit: zero vulnerabilities reported.
- Backend production dependency audit: 12 reported vulnerabilities (8 high, 4 moderate), involving the Cheerio parser dependency chain (domutils, parse5, css-what and dependent packages) and swagger-jsdoc's glob/minimatch dependency chain. Do not apply the suggested forced downgrades. Investigate compatible patched parser and documentation dependencies, regenerate the lockfile, re-run crawler/SEO fixtures and the audit on the same commit. Do not approve the launch gate until high/critical issues are resolved or formally assessed and mitigated by the owner.
- First build's main JS chunk: 414.82 kB minified (previous baseline: 631.63 kB); measure total route transfer, actual mobile load time and all lazy-route behavior separately.

## Dependency remediation
- Replaced Cheerio's incompatible parser/selector dependency chain with pinned parse5 8.1.1 and a bounded, iterative static HTML extraction pass. No script execution, CSS selectors or network fetching by the parser.
- Removed the unmounted Swagger dependencies; the full source import guard and regression suite must pass before merging. No public API route is removed.
- Regenerated the lockfile with npm instead of forcing dependency downgrades. Local production audit reported zero vulnerabilities; CI is the release authority.
- The extractor rejects over-limit input rather than manufacturing SEO results. The input budget matches the 2 MiB crawler limit; the node/depth budget applies to parsed-tree traversal. It is not proof of worst-case load resistance.
