# Bounded local performance results

Tested against isolated `beautyqa` on the Mac Studio. No load was sent through Cloudflare or third-party providers. Results are pilot measurements, not production capacity claims.

| Operation | Load | Result | Status |
|---|---|---|---|
| Health read | Sustained, 603 s | P95 87.52 ms; 1,029 requests | PASS |
| Catalog read | Sustained, 603 s | P95 174.26 ms; 1,067 requests | PASS |
| Workspace snapshot read | Sustained, 603 s | P95 196.99 ms; 1,144 requests | PASS |
| Combined reads | Sustained, 603 s | 3,240 requests; 0 errors; 5.37 requests/s including client think time | PASS |
| Booking writes | 10 concurrent | Median 403 ms; P95 557 ms; 10/10 successful | PASS |
| Booking writes | 25 concurrent | Median 663 ms; P95 1,084 ms; 25/25 successful | PASS |
| Booking writes | 50 concurrent | Median 1,412 ms; P95 2,695 ms; 50/50 successful | PASS for closed beta |

All booking writes used unique future appointments against real CRM availability and were cleaned up in the isolated database. Cross-channel/resource tests and an independent persisted-record overlap query found no conflicting appointment. The prior 50-writer P95 target of 2 seconds is exceeded by 695 ms; owner explicitly accepted the measured latency for closed beta and directed that optimization stop. The saved sustained read run had zero request errors; controlled restart/data-integrity behavior passed separately in the recovery suite. Historical failed performance attempts are retained privately; the passing final read run and final booking run are reported separately above.
