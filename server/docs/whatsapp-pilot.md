# Growbhaya WhatsApp Business pilot

This is a limited operator-configured integration, not a public Embedded Signup release. It is disabled by default. The customer must authorise their own WABA, phone number and limited-access integration token. Never connect the operator's personal number as a fallback. No free-form first contact, approved templates, marketing broadcasts, media, delivery-status processing or automated replies are supported.

## Pilot setup (Meta test account first)

1. In the existing Meta app, configure the WhatsApp product and its app webhook. Use the appropriate currently supported Graph API version shown in the app dashboard.
2. In Render's server-only secret environment, provide the app secret, a random verify token (at least 32 characters), Graph version and the explicit mapping. The WhatsApp app secret and access token must never be placed in the client, Git, screenshots, chat or logs.
3. Configure the following flags and values (example identifiers are fictional; do not use them):
   
   - WHATSAPP_API_ENABLED=true (enables signed webhook and authenticated inbox)
   - WHATSAPP_SEND_ENABLED=false (keep outbound disabled initially)
   - WHATSAPP_APP_SECRET: Meta app secret
   - WHATSAPP_VERIFY_TOKEN: operator-defined random secret
   - WHATSAPP_GRAPH_VERSION: current supported version, e.g. a version displayed by the app
   - WHATSAPP_PILOT_CONNECTIONS: JSON array of objects with workspaceId, businessId, wabaId, phoneNumberId, accessToken. Map only the correct active business and workspace. No reused phone IDs or workspace/business pairs. The secret lives only in the server environment. Verify account permission, access duration and token revocation with Meta.
4. Deploy the backend, then set callback URL to https://ranker-ai-backend.onrender.com/api/whatsapp/webhook and enter the same verify token privately in Meta's dashboard. Subscribe the app to the WABA and messages field using Meta's authorised onboarding workflow. The GET verification challenge is distinct from signed POST events.
5. In Growbhaya Lead CRM, select the mapped business. The status queries the WABA's phone list to verify the configured sender. Send an incoming text from an authorised Meta test recipient. Check that it appears only in that business's inbox. Test another workspace to ensure it cannot see those records.
6. Enable WHATSAPP_SEND_ENABLED=true only after verification, permission, policy and test-recipient checks. Reply to the incoming text manually. Check the receiving phone; provider acceptance in Growbhaya does not prove delivery. Never retry an unknown outcome without checking the business account. Normal billing settings are unrelated.
7. Disable the flags and remove the corresponding mapping/token when the pilot ends; revoke provider access and coordinate deletion under the data-deletion process. Removing a mapping does not itself delete message records.

## Guarantees and limitations

- Signed raw-byte HMAC verification before accepting events; WABA plus phone-number ID match; workspace/business scope and binding for all reads and replies. Incoming duplicate provider IDs and duplicate reply request IDs are indexed; indexes are created at startup when pilot is enabled.
- Replies are available only to the peer in a stored incoming text, within the latest 24-hour customer window, on an active plan, with an explicit operator send flag. The same business's registered phone number is always used. Meta may reject a message or charge under applicable pricing; operator must check those terms and approved recipient scope.
- Inbound text is retained in the WhatsAppMessage collection (not automatically converted to Lead). The CRM's existing website-enquiry copy feature remains separate; a web enquiry is not permission to initiate an API text conversation. No raw webhook logging or arbitrary outbound phone number.
- Inbox displays the latest 200 messages, manual refresh, no media or delivery receipts, no background retry. The manual deletion workflow needs to include WhatsAppMessage records before public rollout. No automated deletion or expiry is promised.
- This is a test/pilot foundation. Public customer self-service connection requires Meta Embedded Signup, app review and appropriate permissions, secure token lifecycle, webhook subscription handling, consent and opt-out workflows, review of privacy disclosures, and end-to-end verification. Do not use these pilot credentials for unrestricted production sending.

Official references:
- https://developers.facebook.com/docs/graph-api/webhooks/getting-started
- https://developers.facebook.com/documentation/business-messaging/whatsapp/overview
- https://www.postman.com/meta/whatsapp-business-platform/documentation/du6gzjv/embedded-signup
- https://whatsappbusiness.com/policy/

Run node --test server/tests/whatsappPilot.test.js for pure logic tests. Test real webhook, DB indexes, tenant scope and authorised test delivery before enabling.
