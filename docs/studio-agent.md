# Website and product writing

## Customer experience

A visitor can describe a business on the home page, choose a store or a website, customise the result and export a free card. The store theme editor accepts local commands such as “Dark grid” and “Mugs = 450”. Exact item matches and explicit prices are required. These changes stay in the sample. The website editor also offers local copy patterns, FAQ drafts, compound edits, undo and redo. Compatible browsers with a ready English LanguageModel can write on the device.

Verified paid owners can select a business in Studio, optionally load its existing copy, choose a writing task and language, inspect the text, and authorise a single request. The AI receives only the displayed name, public copy, up to twelve item names, language and editing instruction. It has no tools for database changes. Apply only the selected fields, then separately review and save the hosted draft. Website publication remains a manual action. Customers who want to retain a draft should save before leaving the tab.

Starter supports a website draft, hero, story and style. Growth and higher add FAQ, service descriptions and product copy. In Products, enter a name and select Help write description. A suggestion changes the description field only, pending Save product. Product media, GST, price, inventory and order status are excluded. Saving an active product can affect the public storefront.

## Limits and deployment

The new endpoint uses existing daily advisor slots and monthly setup credits. Each provider attempt reserves a daily slot. A valid suggestion spends one monthly credit even if discarded. A failed provider response releases the monthly reservation. Identical concurrent requests share a duplicate guard. Plan and verified owner checks run on the server for each request, after business scoping. Existing subscription fees and checkout flags stay unchanged.

Gemini and OpenAI use the existing API key and model settings. At API startup a bounded, non-blocking GET reads model metadata. Logs contain provider name and status only. A successful check does not establish billing availability, quota or output quality. A definitive missing model or invalid credential removes that provider until the next startup. Uncertain checks do not block restricted keys. No automatic retry or fallback. Set STUDIO_AGENT_ENABLED=false and redeploy to turn off the cloud writer independently.

Claude and Perplexity are opt-in. Both require the provider key and model, existing extension and spend workspace enrollment, rates and token caps, and the workspace ID in STUDIO_EXTENSIONS_WORKSPACES. Configure secrets only on the server. Enabling a connector may incur costs. No provider credentials are needed for tests.

The hosted editor retains all media, product names, prices, contact, bookings, checkout, visibility and section order. The user may explicitly transfer the supported layout and colour, replace FAQ entries and match service details to existing catalogue names. Ink and Clay remain preview colours. The hosted editor handles actual launch and account verification.

## Verification

Run client lint, node tests and the production build, server tests and the isolated cash pilot as in the launch workflow. The pilot checks role, workspace, paid tier, duplicate calls, malformed provider output, credit accounting, and product editing. It uses synthetic responses and loopback data. No real model generation, payment or customer publication is part of CI.
