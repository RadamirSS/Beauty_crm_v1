# Defect register

Baseline b191475. Evidence is executable test IDs in TEST_MATRIX.md and sanitized reports; raw traces/backups stay local.

| ID | Severity | Reproduction / root cause | Fix | Regression |
|---|---|---|---|---|
| FIN-01 | P0 | Replay same payment payload/request ID; two ledger rows and two charges. Ledger ignored request IDs. | Persistent SQLite request fingerprint and original-result replay, in the same transaction as ledger/meta updates; one UI ID per payment modal. | FIN-01, FIN-04; native SQLite unit tests |
| FIN-02 | P0 | Payment larger than agreed price accepted. No upper bound. | Reject overpayment, excessive refunds, unknown-price payment and invalid amounts. Preserve refund capability after cancellation. | FIN-02, FIN-06; units |
| FIN-03 | P1 | Append a cash transaction after immutable cash closure; closing totals become stale. | Reject new cash entries for closed dates, allow replay of the original request. | FIN-05; closed-day unit |
| AUTO-02 | P1 | Complete then cancel a booking with queued marketing followups. Appointment metadata remained completed; pending jobs could still run. | Persist cancellation status and suppress pending/retry jobs on cancellation/rescheduling. Stable reminder event IDs survive retries. | AUTO-02, AUTO-04; units |
| BOOK-RESIZE | P1 | Resize appointment then try rescheduling. Code explicitly rejected changed duration. | Preserve booked duration, check full interval/buffers/resources, calculate matching new end. | BOOK-06 |
| AUTH-BUDGET | P1 | More than ten successful logins for same owner exhausted failed-attempt budget. | Clear user/IP failed-attempt counters after successful authentication; retain failed-login/global limits. | Native auth unit; runtime UI logins |
| PERF-01 | P1 | 50-client bursts and sustained reads exceed 1 s P95. Redundant reads, PHP proxy hop/prefork connection contention. | Coalesce concurrent identical reads without retained cache, request-local catalog metadata, direct protected edge→gateway API routing, disable idle internal Apache keepalive. | LOAD, LOAD-BOOK; read-flight unit |
| DEP-01 | P1 | Composer audit found eight PHPMailer advisories and one phpseclib advisory in bundled runtime. | Pinned compatible upgrades 7.4.0 / 3.0.58 only; preserve other runtime dependencies and regenerate autoload metadata. | Composer installed-package audit; full API/browser regression |
| CAL-CARRY | P2 | Day snapshot filtered start date and native query excluded next-day end; grid omitted carryover records. | Fetch adjacent days and use interval intersection; clip day/week/month/mobile display without changing stored start/end. | CAL-02; calendar-time/DST units |
| BOOK-RELOAD | P2 | Reload public booking confirmation: management token lost from memory. | Session-tab storage of the last confirmation/token with guarded restore; no new public data endpoint. | Public browser reload/manage case |
| AUTH-REDACT | P2 | Restricted API snapshots represented hidden paid values as zero. | Use null for unknown/restricted values; keep finance UI permission guards. | Permissions/API tests |
| L10N-ERROR | P2 | Workspace raw server errors mixed languages with selected UI. | Translate error display only, leaving business records/IDs unmodified; add common financial/authentication/validation phrases. | Four-locale browser checks; translation tests |

Tests also caught harness defects (hidden mobile drawer links, duplicate hidden CMS field labels, wrong translated payment button label, repeated isolated cash closure date). Harness corrections preserve meaningful assertions; they are not application fixes. Historical failed traces are retained locally and excluded from Git.

Additional secondary fixes: template creation now returns its persisted identifier (AUTO-05 regression); DST missing/repeated civil times are rejected rather than normalized into another appointment time. Overnight record rendering is tested separately from unsupported multi-day booking creation.

Write-queue follow-up to PERF-01: 50 distinct simultaneous writes initially reached ~4.08 s P95 despite safe serialization. Booking-only metadata reuse (invalidated by supported metadata writes), parallel independent reads and removal of duplicate *full* overlays reduce HTTP fan-out. The full overlay remains under the same exclusive operation, followed by a fresh native availability check immediately before the POST. Availability/customer data are never shared from a stale cache. Booking-load and cross-channel/resource tests gate this optimization.

| FIN-RANGE | P1 | A payment within the selected accounting period for a visit outside it appeared in the ledger but was omitted from the receipt card. Cards summed appointment paid snapshots instead of transaction dates. | Receipt/expense totals now use a shared accounting-date calculation; estimated commissions retain an explicit completed-visit policy. | Financial range unit and real browser/ledger checks |

Native mail safety/performance: the inherited admin notification flag still entered native mail/ICS generation while the pilot promised simulated delivery. A reviewed runtime guard disables native mail notifications and password-email delivery by default; gateway confirmation/reminder jobs remain simulated and tested. Existing notification preferences are not overwritten.

Write-queue follow-up: pending booking intent now uses the existing SQLite WAL store instead of serializing the entire growing JSON history twice per booking. Intent remains durable before the remote write, and uncertain requests are recovered from SQLite after an immediate gateway restart. The completed JSON checkpoint remains backward-compatible; the pending WAL row is removed only after it succeeds. REC-01 now restarts the gateway immediately after the lost upstream response.
