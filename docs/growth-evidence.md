# Growth dashboard verification

Both panels use the existing authenticated, workspace-scoped outcomes route. Grant access to the Growth desk only to an eligible workspace with `OUTCOME_DESK_WORKSPACES`. Each new panel needs a separate opt-in. Keep flags empty until isolated staging is verified. Use exact workspace IDs. Removing a flag restores the previous view without deleting audits, scans or reviews. No migrations or new background jobs are required.

## Website changes

Set `AUDIT_MOVEMENT_WORKSPACES` for eligible workspaces with website audit access. The desk reads the last two saved audits for the business and requested URL. To compare, require distinct saved observations, the same resolved URL and audit version, HTTP 200, a known duration for the later run and non-overlapping measurements. Each check needs a unique key and a measured result on both sides. A failed request, a missing observation or a different URL cannot demonstrate a fix. The two most recent observations are used even when they cannot be compared.

The dashboard lists all actionable findings. High priority comes first, with newly failing checks first within a priority. Review any open check to prepare the existing owner-approved task. An active review keeps its own baseline and approval time. Closing a review does not change the audit. The owner controls any external edit or publication. The comparison measures technical checks only. It does not estimate rankings or claim the change caused new leads.

To verify, use a shop with two checks of one URL. Confirm the before and after evidence and group counts. Choose a still-open issue, then a regression and approve it. Verify the instructions download, close and reload. Duplicate measurements, first scans, redirects and overlap have dedicated tests in `server/tests/auditMovement.test.js`.
