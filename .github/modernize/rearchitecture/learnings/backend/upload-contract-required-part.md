# Required Multipart Upload Contract

Keep a multipart part required at the Spring MVC boundary when the UI and service treat the uploaded evidence as mandatory.

## What Happened

In the Sodimac mermas system (task `java-20261207223333`), the React flow always validated and sent the evidence part as `foto`, and the service rejected a missing/empty image, but the controller declared `@RequestPart(value = "foto", required = false)`. This allowed the HTTP contract to appear optional until later service validation. Making it required gives an immediate, contract-level 400 and preserves the actual rule.

## Takeaway

Use the same multipart part name across the form, `@RequestPart`, README/API contract, and tests. Add a request test for both missing and present parts; keep content type generation in the browser so the multipart boundary is preserved.

## History
- 2026-12-07 (sodimac-mermas-system/java-20261207223333): initial
