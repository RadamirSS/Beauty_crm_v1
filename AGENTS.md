# Beauty CRM v1 agent rules
- Preserve pinned upstream source and license. No changes inside upstream submodule without a documented review.
- CRM is the sole source of truth for availability, clients and appointments. Gateway state is only local tracking metadata.
- Local pilot only; use fictional data. No secrets in commits, browser or logs; do not expose CRM/lab publicly.
- Test source/API contracts, installation, phone-only booking, availability, cancellation, reschedule, idempotency and cross-channel races. Do not claim tests passed unless executed.
- Default Meta off. Real test-number integration only with explicit credentials and allowlisted recipient. Never migrate the master's number without explicit approval.
- Do not claim native WhatsApp Flows, live notifications, payments, AI or production readiness; see docs/acceptance.md, docs/whatsapp.md and docs/integration.md.
- Update STATUS.md with actual test results and blockers after each milestone.

- CRM integrations: one source per pilot; owner portal only. Never activate probe-only providers, accept arbitrary URLs, store plaintext connector keys, automatically migrate records, or silently fall back to another CRM. See docs/crm-connectors.md.
