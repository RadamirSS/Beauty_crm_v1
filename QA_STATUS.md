# Beauty CRM QA release checkpoint

Branch: `feature/professional-workspace`. Recovered source baseline: `b1914757df4fdf533731ba95b8b06d5a87fa133e`.

## Completed in isolated `beautyqa`

- [x] Preserved the live production installation and created private recoverable MySQL, CRM storage and gateway-state backups; restored a separate QA Compose project.
- [x] Ran real API tests for appointment lifecycle/concurrency, authentication/permissions, customer records, services/resources, CMS, communications, finance, inventory/memberships, privacy and analytics.
- [x] Ran real browser route coverage on Chromium, Firefox and WebKit across four languages and desktop/tablet/mobile layouts; primary UI workflows covered separately.
- [x] Ran security checks, interrupted-response/restart recovery checks, and calendar overnight/DST coverage.
- [x] Ran bounded sustained reads: 3,240 requests / 603 seconds / zero errors; P95 health 88 ms, catalog 174 ms, workspace snapshot 197 ms.
- [x] Ran isolated booking concurrency bursts: 10/10, 25/25, 50/50 succeeded; no conflicting appointment records. At 50 simultaneous writers P95 was 2,695 ms (closed-beta accepted; no further optimization planned).
- [x] Fixed duplicate/overpayment paths, cancellation notification invalidation, rescheduling validation, successful-login counter reset, concurrent read fanout, financial date-range totals, overnight calendar display, DST slot validity, template IDs, public booking confirmation persistence, simulated native email guard and uncertain booking-write recovery.
- [x] Updated only the pinned PHPMailer/phpseclib vendor dependencies with available patched versions; PHP and npm dependency audits recorded privately.

## Release gate still pending

- [ ] Final focused regression after checkpoint commit: unit/contract, API integration, extended business operations, permissions, security, UI actions, public booking, calendar UI, browser-route matrix and recovery where applicable.
- [ ] Finish concise sanitized test matrix/report and update suite commands/statuses.
- [ ] Commit and push verified final state to this branch.
- [ ] Create fresh release backup, deploy source revision, then verify local/external HTTPS, owner and reception access, and public booking. Keep production and tunnel running.

## Known pilot limits

Third-party sandbox credentials are unavailable; external CRM, payment and messaging providers remain disabled or in simulation as described in `docs/qa/INTEGRATION_STATUS.md`. The Cloudflare quick tunnel address is temporary. Appointment/payment idempotency, recovery after an uncertain booking write, and real provider operations must be covered by the final recorded regression before a pilot-ready verdict.

Private credentials, customer-level diagnostics, browser state and backups remain in ignored `.local/`; none belong in Git.
