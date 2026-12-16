# Commercial Release 1.0 — implementation increment
Base 8f265c5d. Scope: showroom/frontend only. No changes to gateway, API, database, Docker or Vercel configuration.

## Implemented
- Outcome-focused headline and four explicit product entry labels; preserve editorial grid and direct product tabs.
- Distinct commercial copy on individual, business, booking, sales, client, automation and operations pages. Seven-language new strings and targeted editorial corrections.
- Honest contact UI with configured-channel support (empty until approved contacts are supplied), copy fallback, no transmission from page.
- Local demo reset with confirmation; clears only known demo keys, not language or unrelated storage. Close other demo tabs first. Cross-device limitation explained.
- Frontend-only time-savings calculator with bounded inputs and illustrative disclaimer.
- Client catalog wording, booking step numbering, accessible focus and mobile input sizes; duplicate CMS/growth locale keys removed.
- Updated headline regression and added static commercial translation checks.

## Pending / not claimed
- Actual approved sales contacts, independently verified anonymous access, human visual review of all rendered pages, all seven-language full scenario runs, real Safari/device acceptance, independent linguistic proofreading, asset curation, comprehensive CRM layout/fixture redesign, performance measurements and further workflow acceptance.
- No real integrations or shared server state. Existing features and visual layout preserved rather than rewritten without browser verification.
- Build/deployment results must be recorded from Vercel, not inferred from this file.

## Demonstration
Individual: site -> create fictional booking -> CRM calendar -> client -> record visit/payment -> change price -> check website in same browser.
Salon: site -> team service combination -> CRM calendar -> publish offer -> site -> client portal -> simulated communication. Reset data between demos; never enter real personal data.
