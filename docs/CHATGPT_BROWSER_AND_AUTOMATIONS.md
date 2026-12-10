# ChatGPT integration without public plugin publication

## Three paths

1. **ChatGPT desktop built-in browser / Site tools (WebMCP)**. Visit the actual CRM HTTPS URL at /studio/workspace/#chatgpt. Sign in as owner on the website, enable Site tools in ChatGPT browser settings if supported, then enable site tools in CRM. Copy the localized setup prompt. Browser feature detection registers nine tools on the owner-only ChatGPT page (setup context, prepare setup, seven aggregate analytics tools). The page uses existing authenticated same-origin session and CSRF controls. No OpenAI API key, OAuth identity provider or remote MCP plugin is required for this path. Tools are scoped to this page, removed on navigation/reload/logout and disabled by default; no cross-origin exposure. Registration and actual ChatGPT tool discovery require testing in the desktop app. Standard browser fallback remains functional.
2. **Work / manual JSON fallback.** On eligible personal accounts use ChatGPT Work cloud browser and sign in directly via the secure sign-in flow. The dedicated page exposes current configuration and plan format; copy context/prompt or let Work read the visible page. ChatGPT can produce JSON plan; paste into the form, preview, confirm once, verify. Even ordinary Chat can generate a plan via copy/paste, without access to the site. No passwords, tokens or client records are included in prompts. Work may also use normal forms. No guarantee that scheduled cloud browser sessions persist; test a real run first.
3. **Scheduled analytics via Gmail.** Optional test-only Resend report: configure/verify email channel with a dedicated allowed recipient (e.g. test Gmail). In ChatGPT tab enable daily reports explicitly; CRM worker queues one previous-day aggregate report per current Rome day at/after 08:00 while running. Manual send uses the same durable key. The report uses fixed subject "Beauty CRM TEST daily report YYYY-MM-DD", integer EUR cents, no client names, contacts or free-text content. Existing queue and provider idempotency protect against duplicates; uncertain sends are not blindly retried. Disconnect/disable suppresses pending jobs; older-day jobs are suppressed, not backfilled. Switching email connections can lead to a separate report for that connection, so do not switch while a report is in flight. Cloud host/Resend must be running; email may fail; status shows queue acceptance, not proof of receipt. In ChatGPT connect Gmail; copy the Gmail prompt and provide exact verified sender. Create a Work task triggered by matching incoming Gmail, or daily 09:00 checking report date; verify first report. No custom CRM webhook support in ChatGPT is claimed. This route supports monitoring and analytics, not remote writeback; setup uses browser or JSON.

## Setup operation contract

Version 1 plan: {"version":1,"operations":[...]} with up to 40 ordered operations. Use existing IDs from context; new service/professional aliases such as @newservice / @newstaff must be defined before reference. Allowed actions:
- business: draft business name and solo/salon mode (never automatically publish).
- professional: new staff, explicit name/email, optional existing location, complete weekly plan.
- schedule: full seven-day plan for existing/new professional; null day off, start/end and list of breaks.
- service: create by new alias or edit via existing ID; name/category/description/duration/price in EUR; omitted fields of existing service retained.
- assign: add service to professional; no implicit removal.
- block: future date and interval or full day.
- reminders: 24h/2h reminders and waitlist flags; preserves existing marketing flags.

Server validates exact allowlist, IDs, numeric fields, working-day intervals, duplicate name/email, overlapping appointments/blocks, state fingerprint and expiry; preview does not apply changes. Owner session required, apply requires matching session draft ID, explicit confirmed:true, unchanged settings and a 15-minute window. Existing gateway serializes operations; records are persisted step by step and replay of completed/partial plan returns previous outcome. Upstream EA writes are not a single distributed transaction. Failure may leave earlier changes applied: stop, report partial/uncertain state, reconcile manually before retrying. Do not retry an uncertain create. A draft interrupted while applying remains blocked for that session; inspect actual settings and audit before logging in again. No delete, cancel appointment, financial mutation, message send, permission change, token changes, external CRM switching, or arbitrary HTTP requests are exposed by this setup contract. Site tools prepare only; apply is a visible button with review checkbox. Browser agent should request approval before clicking it.

Remote OAuth MCP implementation remains separate, read-only and disabled by default. Published plugin remains future work; no OpenAI developer registration or approval was performed.

## Verification handoff

Run `TZ=Europe/Rome node --test gateway/chatgpt-setup.test.mjs`, existing gateway tests and build. Test UI languages IT/EN/RU/UK at mobile and desktop. Sign in as owner, create one draft changing working schedule, create service and assign, validate preview has not mutated, confirm and verify catalog/public availability. Test rejected schedule conflict and role, duplicate request and stale preview. In ChatGPT desktop verify actual Site tools discovery and read/prepare, ensure no apply tool and logout removes tools; if unavailable use Work or manual JSON. Verify reports against ledger and actual test email, then enable one Gmail task and test receipt. No real account or browser automation was executed during repository editing. Existing beta deployment unchanged.

Official references:
- https://help.openai.com/en/articles/20001423-using-site-tools-in-the-chatgpt-desktop-app
- https://developer.chrome.com/docs/ai/webmcp/imperative-api
- https://help.openai.com/en/articles/20001280-using-cloud-browser-in-chatgpt
- https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt
- https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt

Source fixture verification: 11 checks passed (context privacy, owner/session, preview, explicit approval, aliases, idempotency, invalid action, stale/expired plan, digest privacy). Eight native Node tests added but not executed here.
