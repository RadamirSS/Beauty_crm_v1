# Beauty CRM QA release checkpoint

Branch `feature/professional-workspace`; baseline `b191475`. Source and tests checkpointed as `ee9de52674bec0dc4f3b018bae00dcfe1888b26d`.

- [x] Preserved production database/configuration and restored recoverable backups into isolated `beautyqa`.
- [x] Fixed and covered 2 P0 and 7 P1 defects. Accepted source visual identity and application structure remain unchanged.
- [x] Final-source core regression: 113 native/API/business/permissions/security/overnight checks passed.
- [x] Final-source browser actions, public booking, calendar and recovery: 20 passed.
- [x] Reused successful three-engine route matrix: 36 passed; reused 10-minute sustained read run: 3,240 requests, zero errors.
- [x] Booking concurrency: 10/10, 25/25, 50/50 successful; no conflicts. At 50 writers P95 2.70 s, accepted for closed beta.
- [x] Final test evidence and known external integration limitations recorded under `docs/qa/`.
- [ ] Commit final report/harness correction and push the feature branch.
- [ ] Fresh release backup, deploy the exact branch revision, verify local/external HTTPS, owner/reception permissions and public booking. Only then set final release verdict.

Pilot limitations: external provider credentials are absent; real external messaging/payments remain disabled. WhatsApp is a simulator. The Cloudflare Quick Tunnel URL is temporary. See `docs/qa/INTEGRATION_STATUS.md` and `docs/qa/KNOWN_LIMITATIONS.md`.

All operational secrets, customer-level diagnostics, browser state and backups remain in ignored `.local/` and are excluded from Git.
