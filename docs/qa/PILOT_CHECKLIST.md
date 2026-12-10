# Pilot release gates

- Accepted visual identity and application structure retained.
- Use only fictional client data and dedicated test accounts; real delivery and live payments stay off.
- Owner must show role Owner and salon mode with 14 sections; reception has four and cannot access owner APIs.
- Database/volume backups must exist privately and restore into a separate project; never use `down -v` on the demo.
- All final unit, real API, browser, security, concurrency, persistence and dependency checks must pass. Critical defects must be closed before declaring READY.
- Review final read/booking performance numbers and remaining limitations; do not hide failed targets under averages.
- Publish only the protected edge through the existing tunnel; verify HTTPS cookies, no localhost redirects and native write rejection.
- Check the deployed health revision and OCI image labels against the released Git commit.
- Keep owner credentials separate from reception, especially in shared browser sessions. Share reception credentials with pilot testers privately.
- Preserve the native engine as a constrained diagnostic fallback, not an alternate writer.
- Real external provider lifecycles remain blocked pending dedicated credentials and acceptance. A simulator entry is not a real receipt.
- Read TEST_REPORT.md verdict and KNOWN_LIMITATIONS.md before onboarding testers; unresolved P0/P1 means NOT READY.
