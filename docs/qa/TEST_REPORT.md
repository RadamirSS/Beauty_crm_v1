# Acceptance run — Beauty CRM closed-beta release

**Runtime:** isolated `beautyqa` restored from the existing Mac Studio installation. The public deployment was not used for destructive or concurrency tests. Test data is fictional. Final application source under test: `ee9de52674bec0dc4f3b018bae00dcfe1888b26d`.

## Result

- **133 current regression checks passed:** Node/native 44; real API integration 27; extended business and recovery cases 16; module operations 11; permissions 5; security 9; overnight calendar 1; browser actions 7; public booking 4; calendar controls 3; restart/recovery and DB integrity 6.
- **3 bounded booking concurrency bursts passed:** 10/10, 25/25 and 50/50 unique bookings succeeded; no overlapping appointments or booking conflicts were found. At 50 simultaneous writers median was 1.41 s and P95 2.70 s. This is accepted for closed beta.
- **36 browser route/locale/viewport/engine cases passed in the existing matrix** (Chromium, Firefox, WebKit; RU/UK/IT/EN; 1440/768/390 px). The unchanged route matrix result was reused; current-source booking, calendar and primary form checks were rerun separately. A redundant route-matrix rerun was interrupted during browser shutdown and is not counted as current-run evidence.
- **Sustained reads:** 3,240 requests over 603 seconds, zero errors; P95 health 88 ms, catalog 174 ms and workspace snapshot 197 ms. Reused existing successful run; not repeated.

No P0/P1 defects remain in the enabled local pilot scope. Two P0 defects (payment replay and overpayment) and seven P1 defects (cash close, stale automation, resized rescheduling, login counter, booking/read contention, bundled PHP advisories, accounting-date totals) were fixed and covered. The first mobile calendar run exposed a test-label mismatch, fixed in the QA selector; rerun passed 3/3. Playwright needed the installed Chromium path supplied explicitly; this was test environment setup, not an app failure.

## Evidence boundaries

Real Easy!Appointments/MySQL and persistent SQLite were used for booking, financial ledger, access control, CMS, inventory, customer, automation and recovery operations. Mock transport is explicitly limited to AI/vendor adapter error and protocol fixtures. Third-party sandboxes were not activated. See `INTEGRATION_STATUS.md` and `KNOWN_LIMITATIONS.md`.

External HTTPS, owner/reception access and public-booking smoke are release gates performed after deployment and are not represented as passed here. Readiness is therefore **pending deployment verification**.
