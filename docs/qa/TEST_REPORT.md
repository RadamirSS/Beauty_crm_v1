# Acceptance report — execution in progress

The final verdict and aggregate counts are generated only after the release regression and external smoke checks. Baseline is b191475; source branch remains feature/professional-workspace. Main is unchanged.

## Evidence levels

- **Real runtime:** restored Easy!Appointments/MySQL, persistent SQLite, API mutations, concurrent channel bookings, independent SQL overlap query, browser forms and all route/locale/engine combinations, controlled process/database interruptions.
- **Real local protocols / mock transport:** SQLite authentication/jobs, encrypted credentials, Instagram signature/replay checks; vendor error fixtures and AI response fixtures. These do not prove external sandbox connectivity.
- **Blocked:** dedicated third-party credentials are absent. No live messaging or real money was enabled.
- **Not implemented:** autonomous receptionist, fiscal/production payments and explicitly listed advanced business rules. See KNOWN_LIMITATIONS.md.

The initial passes reproduced duplicate ledger writes and accepted overpayments. Later regression added closed cash-day protection, obsolete job suppression, successful-login budget accounting, resized rescheduling, accounting-date receipt totals, overnight clipping, DST validation, management recovery after reload and dependency patches. Accepted frontend styling is preserved.

Raw reports, authenticated traces and recoverable backups remain under ignored `.local/qa/` and `.local/backups/`. Committed summaries contain no client records, credentials, cookies or tokens.
