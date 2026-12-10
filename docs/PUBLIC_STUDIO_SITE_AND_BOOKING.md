# Public studio website and booking journey

## Customer-facing website
- Rebuilt the sample Studio Sofia public website as a premium responsive editorial landing page, with clear navigation, service menu, specialist profile, real working hours from the CRM, portfolio, FAQ, contact details, and booking CTAs.
- Service cards are populated from the live CRM catalog, including per-professional pricing, service duration, translations, images, and specialist availability. Price is labelled "from" only when professionals have different prices.
- Existing CMS controls are preserved: published content, logo, accent, theme, font, section visibility/order, FAQ, gallery, SEO metadata, and four supported languages (IT/EN/RU/UK).
- Sample photography and contact details are visibly identified as illustrative demo content; no fake reviews or fabricated client results are presented.

## Booking center
- Replaced the flat form with a guided flow: service -> (professional when more than one offers the service) -> date/time -> contact details -> confirmation.
- The booking calendar shows a seven-day availability strip with open/fully booked/closed/unverified states and free-slot counts. Users can navigate the full configured booking horizon.
- Time choices show both start and calculated end time based on the selected service duration. Per-professional price, service duration, date/time, and total are visible in a live summary.
- Waitlist is a separate, explicit request, with requested date, international phone validation and contact consent. Demo notices remain clearly simulated.
- All slot times are loaded from the CRM APIs. Backend filters the CRM's working hours and breaks, service duration, preparation/cleanup buffers, existing appointments, provider unavailability, connected calendar busy intervals, and resource capacity. Before a booking is written, the complete slot check is repeated; stale slots are rejected.
- Public calendar day state is returned as available, full, closed, or unverified. Schedule data is sourced from the provider's real working plan and date-specific exceptions. All displayed times are Europe/Rome.

## Acceptance and limitations
- Added three native tests for calendar day states, working hours/breaks, service duration/buffers and overlapping appointments. Run: `TZ=Europe/Rome node --test gateway/public-booking-calendar.test.mjs`.
- Run existing gateway test suites and `node --check` for updated modules, then run the public booking browser matrix at desktop, 390px mobile, and tablet widths. Verify a short service and long service on the same day, a service crossing a break, a service near closing time, two overlapping booking attempts, cancellation, rescheduling, and a date-specific working-plan exception.
- No real customer messages are sent by this change. Waitlist delivery remains simulated. No live server deployment or browser execution was performed during this repository edit.
