# Beauty CRM QA release checkpoint

Branch `feature/professional-workspace`; baseline `b191475`. Deployed application revision: `98868de2911e61ba6cf28a760d1bcd24ea47bf0e`. Final QA report commit contains documentation only.

- [x] Preserved production database/configuration and restored recoverable backups into isolated `beautyqa`.
- [x] Fixed and covered 2 P0 and 7 P1 defects. Accepted source visual identity and application structure remain unchanged.
- [x] Final-source core regression: 113 native/API/business/permissions/security/overnight checks passed.
- [x] Final-source browser actions, public booking, calendar and recovery: 20 passed.
- [x] Reused successful three-engine route matrix: 36 passed; reused 10-minute sustained read run: 3,240 requests, zero errors.
- [x] Booking concurrency: 10/10, 25/25, 50/50 successful; no conflicts. At 50 writers P95 2.70 s, accepted for closed beta.
- [x] Final test evidence and known external integration limitations recorded under `docs/qa/`.
- [x] Commit and push source fixes, regression tests and sanitized QA reports to the feature branch; main remains unchanged.
- [x] Fresh private release backup, rebuild/restart CRM and gateway without resetting volumes, verify deployed source revision, local/external HTTPS, owner/reception permissions and public booking.
- [x] Verify public and staff routes are separated, MySQL is not host-published, production services have zero restarts, and the existing tunnel remains running.

## Release verdict

**READY FOR CLOSED BETA.** 133 current regression checks passed; three booking concurrency bursts passed; 36 prior successful UI route matrix cases were reused because the route UI was unchanged; sustained reads passed with zero errors. External role/booking smoke passed after deploying `98868de`. The 50-writer booking P95 is 2.70 seconds and is accepted for closed beta. No unresolved P0/P1 issue remains in enabled pilot scope.

Pilot limitations: external provider credentials are absent; real external messaging/payments remain disabled. WhatsApp is a simulator. The Cloudflare Quick Tunnel URL is temporary. The 50-writer burst is slower than the preliminary 2 s target. See `docs/qa/INTEGRATION_STATUS.md` and `docs/qa/KNOWN_LIMITATIONS.md`.

All operational secrets, customer-level diagnostics, browser state and backups remain in ignored `.local/` and are excluded from Git.
