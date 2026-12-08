# Architecture and data consistency

React 19 + TypeScript + Vite provides the browser application. Express 5 exposes REST APIs. Mongoose connects to MongoDB using a bounded pool. Production serves the compiled React application and API from one origin; development proxies `/api` through Vite. There are no frontend mock APIs.

## Collections

| Collection   | Core fields                                                                                                             | Constraints / indexes                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| users        | name, normalized email, bcrypt passwordHash, role, nominationCount                                                      | Unique email; creation ordering; hash excluded by default                         |
| awards       | title, unique slug, description, eligibility, discipline, ageGroups, active, reservationRevision                        | Unique slug; active + discipline + creation ordering                              |
| nominations  | nominationId, user, award, awardTitle snapshot, nominee details, optional guardian, status, remarks, revision, reviewer | Unique nominationId; unique `(user, award)`; user/date, status/date, date indexes |
| authsessions | JWT jti, user, expiresAt                                                                                                | TTL expiration; user index; expiration checked on reads                           |
| ratebuckets  | SHA-256 scoped IP/user/window key, count, expiresAt                                                                     | Unique key; TTL cleanup; shared across API instances                              |
| audits       | actor, action, target, before/after review values, timestamp                                                            | target/date index; review audit commits with status update                        |

Actual definitions and explicit index creation: `server/models.ts`. Category sample data: `server/seed-data.ts`. The seed is idempotent and never overwrites an existing account or category.

## Concurrency-safe submissions

One MongoDB transaction:

1. Conditionally increments the user's counter only when it is below two. Concurrent requests for that user contend on the same document, so snapshot retries cannot pass a stale quota check.
2. Checks for a duplicate category. The unique `(user, award)` index is an independent final safeguard.
3. Updates the selected award only if it is active and allows the submitted age group. The award write serializes against concurrent deactivation/eligibility edits.
4. Inserts the nomination with a UUID-backed reference and a snapshot of the award title.
5. Commits with majority write concern. Any validation, duplicate, or insert failure rolls back the counter and award change.

MongoDB's transaction helper retries transient write conflicts. A replica set is required; startup rejects a standalone MongoDB deployment. An Atlas free cluster and the supplied local replica set both support this model. Status changes similarly commit with their audit record and compare an expected revision to prevent silent overwrites.

## Security controls

- Bcrypt cost 12; passwords never returned or logged. Strict body schemas reject role/status/mass-assignment fields.
- JWTs use a fixed HS256 algorithm, issuer, audience, one-hour expiry, and an opaque session ID. Auth checks the server-side session and current user role on each request. Logout immediately invalidates replayed cookies.
- Cookies are HttpOnly, SameSite=Lax, Secure in production. Unsafe requests require an exact configured Origin, including login and registration, to prevent cross-origin requests. No permissive CORS.
- Helmet headers and CSP; same-origin assets; HTTP(S)-only social links rendered as links and never fetched by the server. User text is escaped by React.
- Bounded input sizes, escaped regex search, ObjectId validation, pagination caps, query timeouts, database pool limits, shared rate limits, redacted errors and request correlation IDs.
- No public admin signup. Bootstrap uses explicit seed credentials. Atlas credentials belong in ignored `.env`; use a database-scoped role and a restricted network allowlist.
- Tests use fictional data on a disposable database; browser demos also use fictional identities.

## Capacity and operational boundaries

The app is designed to preserve correctness during concurrent writes; that is different from unlimited throughput. The Atlas free tier has finite connections, CPU, storage and network capacity and no production SLA. Do not treat a passing local smoke test as a capacity guarantee.

The connection pool uses maximum 30, minimum 2, maximum 2 concurrent connection creations, 5-second queue wait, 10-second server selection, and 15-second socket timeouts. Most reads have a 5-second execution budget. Server request/header timeouts and graceful shutdown limit dangling work. Startup creates declared indexes without dropping existing indexes.

Known scaling tradeoffs:

- Writing an award during submission ensures strict deactivation ordering but serializes writes for a popular category. For sustained high-volume traffic, use a category version/availability model with an explicitly defined deactivation policy and benchmark it before changing this guarantee.
- Database-backed rate limiting is shared and durable but adds a write per request. Move rate buckets to Redis and apply edge throttling for large deployments.
- Escaped substring search is bounded but may scan records. Move to Atlas Search or a dedicated indexed search service for large datasets.
- Offset pagination is capped at 1000 pages. Switch to cursor pagination for deep datasets. List item reads and counts can change between concurrent writes; use a snapshot if an exact export is required.
- Add caching for public award lists, monitoring/alerts, scheduled backups on a suitable paid tier, automated restore drills, external secret management and a measured load/capacity plan for production.
- Account email verification, password reset, MFA, abuse detection, and a privacy/retention policy are deliberately outside this assessment scope and should precede a real public launch.

The app is an assessment implementation, not a claim of zero possible defects or security risks.
