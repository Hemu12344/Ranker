# Landing page demos and free tools

## Scope and acceptance

The public page keeps the [three signup paths](public-entry-release.md). The first release shipped in [PR 36](https://github.com/Hemu12344/growbhaya/pull/36) at 787d37a. The Render server remains at 1fb7486. This release adds a public step before signup. The existing authenticated permissions, pricing, onboarding and approval gates remain authoritative.

| Path | A visitor can try without an account | Human decision shown in the film |
| --- | --- | --- |
| [Shop](https://growbhaya.com/?start=local&lang=hinglish) | Type a business name, edit the suggested category, headline and style, download a PNG concept. The same local category rules used in setup support nine categories including a general fallback. | The owner checks copy, prices and the final quote before authorizing publication. |
| [Website](https://growbhaya.com/?start=web&lang=en) | Inspect the URL's scheme, format, length and path, edit the suggested search title and description, download text. | The website owner checks facts and decides whether to change a page. |
| [Clients](https://growbhaya.com/?start=team&lang=en) | Download a blank comparison worksheet or enter two mention counts over the same number of answers to calculate percentages and their difference in percentage points. | A lead checks the client, period and recipient before sharing. |

The examples illustrate possible model roles and simulated answers. They do not call providers, measure rankings, generate paid pages or submit approval records. The URL tool never visits the submitted address. Results are local and are not transferred to signup. The sample approval buttons change the demo only. Visitors must still use an authorized workspace for account actions.

## Privacy and motion

After 4.2 seconds the visitor can accept a preference cookie, choose essentials only or defer. The host-only cookie gb_landing_v1 records either essential or one validated combination of intent and language for 180 days. It uses SameSite=Lax and Secure on HTTPS. There are no tracking identifiers. A public footer control allows the visitor to revise their choice. Revoking consent overwrites the preference with essential. An explicit landing link takes precedence over remembered choices.

## Automatic demos

Each landing audience has four silent films. Its playlist advances on the natural end of each clip and loops to the first. The text list follows the current example. The player has no transport buttons, scrubbing, manual chapters or native controls. The hands-on sample above it still supports direct actions, including colour choices. Human review of a sample never sends a request.

| Audience | Four video examples | Products menu | Solutions menu | Resources menu |
| --- | --- | --- | --- | --- |
| Shop | Voice to website, bakery cart, appointment, delivery route | Shop link | Low stock | Opening checklist |
| Website | AI mentions, search title, citations, enquiry sources | Page indexing | Review reply | Customer FAQ |
| Agency | Competition, branches, permissions, report | Client inbox | Task assignment | Credit usage |

The shared registration page starts with the visitor's chosen audience, or Shop for a direct link. It then alternates audiences and shows all twelve examples without changing the signup path, form fields or language. On narrow screens the form comes first. The business directory starts with the second film for each group. Menu previews use nine separate animated SVG interfaces and no videos. They rotate while the dropdown is open and visible. Links and Escape behaviour are unchanged.

Playback starts only when the relevant example is on screen. Leaving the viewport or hiding the browser tab removes the movie element. Muted inline clips have first-party posters. A blocked player falls back to the poster and advances. Reduced motion and data saver visitors see a static example without downloading a video. A separate Reduce motion preference under registration and in the landing footer lasts for the current app session and uses no browser storage. Captions and summaries support English, Hindi and Hinglish. The text drawn inside the clips and miniature examples is primarily English.

## Reproduce and verify

- After client dependencies are installed, regenerate the silent H.264 clips and WebP posters from the canvas source with `python client/scripts/demo-film/render.py`. This uses Playwright, Chromium, FFmpeg with libx264, the existing merchant image and the local DM Sans package. The rendered assets ship in client/public/tours. Builds do not need FFmpeg.
- Run the normal frontend tests and lint in client. The landing unit checks are in `tests/landingTools.test.mjs` and `tests/stories.test.mjs`. The existing mobile storefront CI job runs the public browser scenarios through `scripts/adaptive-entry-fixture.py`. The fixture rejects unexpected remote requests and writes. It covers private downloads, invalid inputs, preference revocation, motion, automatic advancement and looping, menu rotation, registration continuity and sample decisions.
- Require the normal PR checks, a working exact-revision Amplify preview and a clean production build before release. Verify both live domains, API readiness, login and session preflights, all 24 video and poster files, downloads and scrolling without submitting an account. Keep the AWS branch quota investigation separate. No preview grants access to production accounts.
- For rollback, rebuild with VITE_LANDING_TOOLS=false. The previous adaptive landing, registration, dashboard demo and workspace gates remain available. The landing preference is ignored when disabled. No server, database, DNS or entitlement changes are required.

Remaining evidence includes real-device testing in mobile Safari and Android Chrome and observation of first-time shop owners. Keep the isolated merchant launch and paid integrations behind their existing gates.

## First release evidence

Local checks passed on the release code before opening the PR.

- 101 frontend tests, 300 backend tests and seven upgrade checks passed. Lint and both runtime dependency audits passed.
- Chromium passed 19 storefront checks and nine public entry checks. Browser tests caught a duplicate accessible button name and a focus issue on dismissal. Both were fixed and retested. The three real clips also passed a separate playback, scroll, review and export check.
- Four paired build checks and 15 isolated commerce checks passed against a disposable database. The backup restore and the fallback landing build passed. No production transactions or accounts were used.

Hosted results and revisions are recorded on the release pull request.

## Automatic demo release checks

- The new set has nine original eight-second animations alongside the three existing twelve-second films. FFprobe confirmed 12 silent 960 × 720 H.264 streams totalling 108 seconds. All 12 posters are present.
- The browser exercise caught a scroll jump when switching audiences. Changes made in the demo section now keep that section in view. Changes made above it keep the original position. Test signup initializes its Google challenge from a local stub and never contacts a provider.
- Release verification must cover both ordinary and reduced motion, local/website/team wraparound, nine independent menu examples, shared registration and rollback. Production verification uses no account submissions. For a full visual rollback to the previous release, revert the release PR through normal review and CI. For an emergency opt-out, use the existing landing tools flag described above.
- Local release evidence at c69b637 passed with 103 frontend, 300 backend and seven upgrade tests, lint and both runtime dependency audits. Chromium passed 19 storefront checks, 11 entry and registration scenarios, and separate playback checks covering the twelve clips, all nine menu examples, data saver and rejected autoplay. The opt-out build worked. Four paired checks, 15 isolated commerce checks and the synthetic backup restore passed using a fresh disposable database.
- Physical iOS Safari and Android Chrome remain unverified. The release pull request records hosted checks and revisions.
