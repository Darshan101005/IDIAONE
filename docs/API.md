# OCAI REST API

Base URL: `http://127.0.0.1:4000/api`. In the browser use `/api` through Vite or the production Express server.

Every mutation requires `Origin: http://127.0.0.1:5173` in local mode (the exact configured `APP_ORIGIN` in other environments). JSON requests use `Content-Type: application/json`. Login and registration set an HttpOnly JWT cookie; retain it in Postman's cookie jar. Tokens are never placed in localStorage or returned to JavaScript.

Success: `{ "success": true, "data": { ... } }`. Failure: `{ "success": false, "error": { "code": "...", "message": "...", "requestId": "...", "details": [{ "field": "...", "message": "..." }] } }`. `details` is present on validation errors only.

## Endpoints

| Method | Endpoint                        | Access    | Behavior                                                                                     |
| ------ | ------------------------------- | --------- | -------------------------------------------------------------------------------------------- |
| GET    | `/health`                       | Public    | Readiness; 503 when MongoDB is disconnected                                                  |
| POST   | `/auth/register`                | Public    | Name, email, password (min 8 chars); creates a creator account and session                   |
| POST   | `/auth/login`                   | Public    | Email and password; issues session or returns `requiresTwoFactor` + `challengeToken`         |
| POST   | `/auth/login/2fa`               | Public    | Verifies 6-digit TOTP or recovery code against `challengeToken` and issues session           |
| GET    | `/auth/me`                      | Signed in | Current user profile, role, avatar, 2FA status, nomination count                             |
| POST   | `/auth/logout`                  | Signed in | Revokes the current JWT session and clears cookie                                            |
| GET    | `/auth/sessions`                | Signed in | Lists active device sessions for the signed-in account                                       |
| DELETE | `/auth/sessions`                | Signed in | Signs out all other active device sessions                                                   |
| PATCH  | `/profile`                      | Signed in | Updates profile details (name, phone, state, city, creator handle, social URL, bio)          |
| POST   | `/profile/avatar`               | Signed in | Multipart image upload (PNG/JPG/WEBP ≤ 5 MB) to Cloudinary `IDIAONE/avatars`                 |
| DELETE | `/profile/avatar`               | Signed in | Deletes profile avatar from Cloudinary and clears profile photo                              |
| POST   | `/profile/password`             | Signed in | Verifies current password, updates password, and revokes other sessions                      |
| POST   | `/profile/2fa/setup`            | Signed in | Generates TOTP secret (encrypted at rest) and QR code data URL                               |
| POST   | `/profile/2fa/verify`           | Signed in | Verifies 6-digit TOTP code, enables 2FA, and returns 8 single-use recovery codes             |
| POST   | `/profile/2fa/disable`          | Signed in | Disables 2FA after verifying current password and valid TOTP or recovery code                |
| GET    | `/awards`                       | Public    | Paginated active categories; search, discipline                                              |
| GET    | `/awards/:id`                   | Public    | One active category                                                                          |
| POST   | `/nominations/upload-photo`     | Creator   | Multipart nominee portrait upload (≤ 5 MB) to Cloudinary `IDIAONE/nominations`               |
| POST   | `/nominations`                  | Creator   | Atomic nomination submission, 201 (creator accounts only)                                    |
| GET    | `/nominations/me`               | Creator   | Only the current creator's nominations; status filter                                        |
| GET    | `/admin/dashboard`              | Admin     | Creators, admins, nomination pipeline counts, active awards, recent submissions & audit feed |
| GET    | `/admin/nominations`            | Admin     | Paginated search; status, awardId, userId filters                                            |
| GET    | `/admin/nominations/export`     | Admin     | Downloads filtered nominations as an RFC-4180 CSV export                                     |
| GET    | `/admin/nominations/:id`        | Admin     | Full nominee information                                                                     |
| PATCH  | `/admin/nominations/:id/status` | Admin     | Status, remarks, expected revision; audited update                                           |
| GET    | `/admin/awards`                 | Admin     | Paginated categories, including inactive; search and active filter                           |
| POST   | `/admin/awards`                 | Admin     | Create category                                                                              |
| PATCH  | `/admin/awards/:id`             | Admin     | Partial edit, including activation and eligibility                                           |
| GET    | `/admin/users`                  | Admin     | Paginated registered creators; name/handle/email search                                      |
| GET    | `/admin/users/:id`              | Admin     | Creator details and associated nominations                                                   |
| GET    | `/admin/admins`                 | Admin     | Paginated list of all administrators with 2FA status and `isSelf` flag                       |
| POST   | `/admin/admins`                 | Admin     | Create an additional administrator account (audited)                                         |
| PATCH  | `/admin/admins/:id`             | Admin     | Edit existing administrator's name, email, or reset password (audited)                       |
| DELETE | `/admin/admins/:id`             | Admin     | Delete another administrator account (self-deletion strictly blocked; audited)               |

## Pagination and filters

List responses contain `items` and `pagination: {page, limit, total, pages}`. Defaults: page 1, limit 12. Limits: page 1–1000, limit 1–50, search up to 100 characters. Sort order is creation date descending with `_id` as a deterministic tie-breaker. Empty lists have `pages: 0`.

`GET /admin/nominations?page=1&limit=10&status=Pending&search=creator`

Disciplines: `Digital`, `Lifestyle`, `Arts`, `Impact`, `Junior`. Statuses are case-sensitive: `Pending`, `Accepted`, `Rejected`. The admin category `active` filter accepts `true` or `false`.

## Request examples

Registration (password length 12–72 characters and at most 72 UTF-8 bytes):

```json
{
  "name": "Fictional Creator",
  "email": "fictional@example.test",
  "password": "A-long-demo-passphrase!"
}
```

Nomination (`awardId` is a database ObjectId obtained from `/awards`):

```json
{
  "awardId": "REPLACE_WITH_AWARD_OBJECT_ID",
  "nominateFor": "self",
  "nomineeName": "Fictional Creator",
  "ageGroup": "18-25",
  "email": "fictional@example.test",
  "mobile": "+919876543210",
  "socialUrl": "https://example.com/fictional-creator",
  "bio": "A fictional creator making original educational stories for a fictional community."
}
```

`nominateFor` accepts `self` or `someone`. Age groups: `8-17`, `18-25`, `26-40`, `41+`. Biography: 30–2000 characters. Mobile: 8–15 digits, optional leading `+`. Public profile URL: HTTP or HTTPS, maximum 500 characters, no embedded credentials.

For `8-17`, include the following object; it is rejected for adult nominees to avoid unnecessary collection:

```json
{
  "guardian": {
    "name": "Fictional Parent",
    "relationship": "Parent",
    "email": "parent@example.test",
    "mobile": "+919876543211",
    "consent": true
  }
}
```

Create category:

```json
{
  "title": "Fictional Creator Award",
  "description": "Recognising thoughtful original educational work.",
  "eligibility": "Creators aged 18+ with an original public portfolio.",
  "discipline": "Digital",
  "ageGroups": ["18-25", "26-40", "41+"],
  "active": true
}
```

Review (send the `revision` returned with the nomination):

```json
{
  "status": "Accepted",
  "remarks": "The fictional portfolio meets the category criteria.",
  "revision": 0
}
```

## Business rule and error semantics

- At most two nominations per account, each in a distinct category, including nominations for someone else. Rejection does not release a slot. The assessment has no withdrawal/edit feature.
- A retry after a successful submission returns 409 rather than creating a second nomination. Refresh My nominations after an uncertain network response.
- Award age groups are machine-enforced. Free-text eligibility describes review criteria that cannot be automatically verified.
- Admin changes preserve the submitted award title in existing nominations. Deactivation blocks new submissions and preserves historical records.
- Review uses optimistic concurrency: a stale `revision` returns 409 `STALE_REVIEW`; refresh and review the latest record.
- 400: validation or malformed JSON. 401: missing, invalid, expired, or revoked session. 403: origin/role rejection. 404: unavailable record. 409: duplicate, quota, or stale review. 413: body exceeds 32 KB. 422: inactive or age-ineligible award. 429: rate limit. 503: database unavailable/busy. 500: unexpected error without internal details.
- Shared fixed-window limits: 300 API requests/minute/IP; 20 authentication attempts/15 minutes/IP; 20 nomination attempts/minute/user. `Retry-After` accompanies throttling.

## Quick curl session

```sh
curl -c cookies.txt -H 'Origin: http://127.0.0.1:5173' -H 'Content-Type: application/json' -d '{"email":"creator@example.test","password":"DemoCreator!2026"}' http://127.0.0.1:4000/api/auth/login
curl -b cookies.txt http://127.0.0.1:4000/api/nominations/me
```

The demo password above is only for `npm run dev:local`. Atlas seed passwords are configured separately. Keep cookie files outside source control.
