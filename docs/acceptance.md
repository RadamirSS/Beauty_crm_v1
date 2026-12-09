# Pilot acceptance checklist

Status: not executed. The repository has been prepared via GitHub API; Docker is not available in the authoring environment.

1. Clone with submodule and verify `git -C upstream/easyappointments rev-parse HEAD` matches d30cba6d90772e3a76dcba358322e55746704339.
2. Configure unique passwords; validate compose; build and start. Inspect logs and install CRM.
3. Create fictional provider and services (e.g. Extension classiche 90 min EUR 60, Laminazione 60 min EUR 45), provider timezone Europe/Rome, working schedule and breaks. Configure customer fields and test phone +39 with fictional data; verify whether email may be optional.
4. Open Italian landing and embedded booking on desktop and phone-sized viewport. Full-page fallback must work; services and dates come from CRM.
5. Book a free slot; verify client, service, start/end and phone in CRM. Refresh a second browser and verify the occupied interval is gone.
6. Reschedule and cancel with the native manage link. Verify availability changes; verify overlapping concurrent requests do not create double booking. If concurrency fails, block launch and design a safe transactional approach.
7. Restart containers and verify persisted appointment. Verify no DB port is published and config.php / application / system / vendor / sensitive storage paths are denied.
8. Check API auth and HTTP responses; use a test key server-side. Remove test data after verification.
9. Before any public deployment: review upstream security updates, artifact integrity, TLS, backups, rate limits, email/notification settings, privacy policy and GDPR, upload rules and admin access.
