# Beauty CRM v1 agent rules
- Preserve the pinned upstream code and original license. No edits to the submodule for this pilot.
- Keep the CRM as the authoritative booking database. Do not invent availability or duplicate records in a second scheduler.
- Scope first: local Docker setup, Italian landing, real upstream booking UI and smoke tests.
- Do not expose admin/API keys in the browser, commit secrets, publish a public deployment, or import real customers.
- Use Europe/Rome for demo provider; verify cancellation, reschedule and concurrent booking before any rollout.
- Later API integration must be server-side and verify exact upstream contracts. No WhatsApp or AI in this milestone.
- Update docs/acceptance.md with actual test results, including failures. Do not mark unexecuted tests passed.
