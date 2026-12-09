# WhatsApp: two test modes

## 1. Local simulator (default)
Open /studio/chat.html, use a fictional international-format phone, type PRENOTA, choose the service number, date YYYY-MM-DD, time HH:MM, name, simulated reminder preference, then SI. Use SPOSTA or ANNULLA to manage the most recent appointment in the same chat session. This calls the same booking gateway as the site. The CRM must be installed and API key configured. No network request to Meta, no real WhatsApp delivery. Reset starts a new conversation; it does not cancel appointments. The chat uses text, not an actual Meta Flow.

## 2. Meta Cloud API test number (optional)
Official Meta collection: https://www.postman.com/meta/whatsapp-business-platform/documentation/wlk6lh4/whatsapp-cloud-api
1. Create a Meta developer app with WhatsApp, select its test business number, add and verify your own test recipient. Do not migrate the master's number.
2. In .env set META_MODE=test, META_GRAPH_VERSION (a supported version shown in the Meta dashboard, including v prefix), META_PHONE_ID, META_ACCESS_TOKEN, META_APP_SECRET, META_VERIFY_TOKEN (random), META_TEST_RECIPIENT (+ international verified number). Recreate gateway with docker compose up -d --force-recreate gateway.
3. Expose ONLY port 8082 through an authenticated/controlled HTTPS development tunnel that permits Meta callbacks; do not expose port 8080, CRM, simulator, or lab. Callback URL: https://YOUR-TUNNEL/webhook. Configure verification token and subscribe to messages; subscribe the app to the test WABA where required.
4. Send PRENOTA from the verified recipient to the test number. Verify the response, complete the text flow, then verify CRM calendar and availability. Disable tunnel and set META_MODE=off afterwards.

The webhook checks raw-body HMAC, verifies sender and phone-number ID, and persists message IDs. It replies to inbound text messages only; no templates or outbound reminder sending. Inbound handling is synchronous and at-most-once in this local prototype; before production use a durable webhook queue and explicit retry/reconciliation. Never expose the local lab to the Internet. This mode has not been tested with Meta credentials.

## Next: native WhatsApp Flows
Use official Meta Flows Builder appointment example and its current JSON schema (https://developers.facebook.com/docs/whatsapp/flows/). Screens: SERVICE -> PROVIDER (if needed) -> DATE (CalendarPicker) -> SLOT (server-provided) -> REVIEW -> COMPLETE. Use an encrypted data-exchange endpoint, RSA public-key registration and AES-GCM response handling per Meta spec. Server actions must call the same booking service with validated service/provider/date and a unique request ID. Handle stale slots and duplicate submits; no booking until final CRM success. Flow schema, encryption and publishing are NOT implemented yet. Test draft Flow on Meta test number before production. Approved utility templates, opt-in and delivery status handling are required before real reminders. Marketing must be separate, opt-in only.
