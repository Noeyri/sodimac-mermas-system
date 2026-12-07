## [java-20261207223333] Synchronized Spring and React API contracts
- Confirmed client paths/methods, DTO property names and role gates match the Spring controllers; the concrete upload gap was `@RequestPart(required = false)` conflicting with service/UI requirements for a photo.
- Existing `application.properties` defaults `DB_USER=postgres` and `DB_PASSWORD=admin`; the root README and backend README were inconsistent. Kept the application setting and corrected documentation instead.
- The local application can be runtime-probed with the local PostgreSQL instance; read-only routes returned expected status codes. Avoided approval and successful upload probes because they mutate stock/report data.
- JDK 21.0.7 is installed at `C:\Program Files\Java\jdk-21` but the default PATH selects JDK 23.0.2. A clean Maven build on 23 did not discover Lombok processors; setting `JAVA_HOME` and PATH to JDK 21 clean-compiled all 61 classes and passed tests without changing the POM.
- Frontend tests/build must run with `npm --prefix frontend ...` at repo root (or after changing to `frontend/`); plain `npm test` at repo root fails because no root `package.json` exists.
- On this Windows setup `bash` resolves to a WSL shim without `/bin/bash`; `C:\Program Files\Git\bin\bash.exe -n` validates POSIX startup scripts.
- Learnings consumed: none.
