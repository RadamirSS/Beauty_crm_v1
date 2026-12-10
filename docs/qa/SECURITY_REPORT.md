# Security acceptance scope

Authorized targets: isolated beautyqa loopback stack and low-volume checks on the project's existing Cloudflare URL. No third-party attack/load traffic and no real customer messaging/payment.

## Runtime controls exercised

- Owner/manager/reception/provider/accountant authorization at API level, own-provider appointment scope, customer history/photo restrictions, finance redaction, password-change/disable revocation, logout and CSRF.
- HttpOnly, SameSite=Strict, path-scoped workspace cookies. External Secure attribute is checked in release smoke. Secrets and hashed session records are never placed in browser storage by workspace authentication.
- Raw traversal, encoded path rejection, SQL-like login input, protected native API/install/console paths and native mutation rejection, cross-origin/MIME rejection, public burst limiting with structured 429/Retry-After.
- File upload size/type/signature checks; consent withdrawal removes private photo records; anonymous/reception photo export denied. CMS stored-script payload renders as literal text in actual browser, not execution.
- Snapshot output checked for infrastructure secrets. External endpoints, webhook activation and provider hosts stay allowlisted/disabled unless explicitly configured for dedicated tests.
- Production baseline: zero ledger entries/overpaid records, SQLite integrity OK, nine customer records with no non-fictional email domains; this is a limited aggregate check, not a legal data audit.

## Remediation

Two financial integrity defects, cash-close immutability, obsolete automation jobs, failed-login budget accounting, metadata/read admission and private-value redaction were corrected. See DEFECTS.md and TEST_MATRIX.md.

Composer audit initially returned nine advisories: eight PHPMailer (<7.4.0) and one phpseclib (<3.0.58). Runtime overlay pins 7.4.0 / 3.0.58, retains other installed dependency versions, updates Composer metadata and regenerates autoload files. Installed-package audit then returned no advisories/abandoned packages. Frontend and QA-tool npm audits returned zero known advisories. This is an advisory-database result at execution time, not proof of absence of undiscovered vulnerabilities.

## Boundaries

The main Mac Studio is not exposed as an unrestricted system administration surface. Only the protected edge is tunneled; MySQL and Docker socket are not published, gateway/webhook ports bind loopback. A native legacy console remains constrained; production tenancy, fiscal/legal acceptance and live provider authorization are out of scope and disabled. No authenticated traces, backups, tokens or passwords are committed.
