# Landing page demos and free tools

## Scope and acceptance

The public page keeps the [three signup paths](public-entry-release.md). The previous live client was 5144d17 and the unchanged Render server was 1fb7486. This release adds a public step before signup. The existing authenticated permissions, pricing, onboarding and approval gates remain authoritative.

| Path | A visitor can try without an account | Human decision shown in the film |
| --- | --- | --- |
| [Shop](https://growbhaya.com/?start=local&lang=hinglish) | Type a business name, edit the suggested category, headline and style, download a PNG concept. The same local category rules used in setup support nine categories including a general fallback. | The owner checks copy, prices and the final quote before authorizing publication. |
| [Website](https://growbhaya.com/?start=web&lang=en) | Inspect the URL's scheme, format, length and path, edit the suggested search title and description, download text. | The website owner checks facts and decides whether to change a page. |
| [Clients](https://growbhaya.com/?start=team&lang=en) | Download a blank comparison worksheet or enter two mention counts over the same number of answers to calculate percentages and their difference in percentage points. | A lead checks the client, period and recipient before sharing. |

The examples illustrate possible model roles and simulated answers. They do not call providers, measure rankings, generate paid pages or submit approval records. The URL tool never visits the submitted address. Results are local and are not transferred to signup. The sample approval buttons change the demo only. Visitors must still use an authorized workspace for account actions.

## Privacy and motion

After 4.2 seconds the visitor can accept a preference cookie, choose essentials only or defer. The host-only cookie gb_landing_v1 records either essential or one validated combination of intent and language for 180 days. It uses SameSite=Lax and Secure on HTTPS. There are no tracking identifiers. A public footer control allows the visitor to revise their choice. Revoking consent overwrites the preference with essential. An explicit landing link takes precedence over remembered choices.

Each original 12-second video has three selectable chapters, matching on-page explanations in English, Hindi and Hinglish and a static poster. Text inside the videos is English. The active clip starts muted when visible, pauses offscreen and stops on review. With reduced motion or a browser data saver signal it waits for user action. The rotating example roles have a separate pause control. No sound or third-party embeds are included.

## Reproduce and verify

- After client dependencies are installed, regenerate the silent H.264 clips and WebP posters from the canvas source with `python client/scripts/demo-film/render.py`. This uses Playwright, Chromium, FFmpeg with libx264, the existing merchant image and the local DM Sans package. The rendered assets ship in client/public/tours. Builds do not need FFmpeg.
- Run the normal frontend tests and lint in client. The landing unit checks are in `tests/landingTools.test.mjs`. The existing mobile storefront CI job runs the public browser scenarios through `scripts/adaptive-entry-fixture.py`. The fixture rejects unexpected remote requests and writes. It covers private downloads, invalid inputs, preference revocation, motion, chapter navigation and demo decisions.
- Require the normal PR checks, a working exact-revision Amplify preview and a clean production build before release. Verify both live domains, API readiness, login and session preflights, all six media files, downloads and scrolling without submitting an account. Keep the AWS branch quota investigation separate. No preview grants access to production accounts.
- For rollback, rebuild with VITE_LANDING_TOOLS=false. The previous adaptive landing, registration, dashboard demo and workspace gates remain available. The landing preference is ignored when disabled. No server, database, DNS or entitlement changes are required.

Remaining evidence includes real-device testing in mobile Safari and Android Chrome and observation of first-time shop owners. Keep the isolated merchant launch and paid integrations behind their existing gates.

## Release evidence

Local checks passed on the release code before opening the PR.

- 101 frontend tests, 300 backend tests and seven upgrade checks passed. Lint and both runtime dependency audits passed.
- Chromium passed 19 storefront checks and nine public entry checks. Browser tests caught a duplicate accessible button name and a focus issue on dismissal. Both were fixed and retested. The three real clips also passed a separate playback, scroll, review and export check.
- Four paired build checks and 15 isolated commerce checks passed against a disposable database. The backup restore and the fallback landing build passed. No production transactions or accounts were used.

Hosted results and revisions are recorded on the release pull request.
