# PeopleMed API Contract

The HTTP contract between `peoplemed-backend` and `peoplemed-frontend`. It
describes what the backend does **today**, including known issues. The backend
owns this file: any feature that changes an endpoint updates it in the same
change, and the updated copy goes to the frontend repo.

Product requirements live in `docs/peoplemed.md`.

## Basics

- **Base URL:** `https://api.peoplemed.ng/v1` in production; `http://localhost:5000/v1` in development (`PORT` env var, default 5000).
- **Format:** JSON request and response bodies. Send `Content-Type: application/json`.
- **Auth:** `Authorization: Bearer <token>`, with the token from `POST /auth/login`. No cookies.
- **IDs:** UUID strings.
- **Dates:** ISO 8601 strings.
- **Enums:** lowercase snake_case strings (see [Enums](#enums)).

### Token

The JWT payload has `id` (user id), `role`, `profileId` (Professional or
Recruiter id; absent for admins) and `username`. It expires after
`JWT_EXPIRES_IN`, default **1 hour**. Logout is client-side only: delete the
token. The server does not revoke it.

### Roles

| Role | Can use |
|---|---|
| `professional` | Browse, recommended and apply to jobs; create forum posts; update own professional profile |
| `recruiter` | Create and manage own jobs, applicants and matches; update own recruiter profile |
| `admin` | Admin routes, generate long-lived tokens |
| Anonymous | Register, login, verify email, reset password, public job board, read forum, health |

### Response shape

Success:

```json
{ "success": true, "message": "Jobs fetch successful", "data": { }, "error": null }
```

Error:

```json
{ "success": false, "message": "Post not found" }
```

> Not every endpoint follows this yet. Some return `{ message }` or
> `{ message, job }` without `success`/`data` (marked **shape varies** below).
> Read `message` defensively and rely on the HTTP status for success or failure.
> Backend item 12b makes the shape consistent.

### Standard errors

| Status | When | Body |
|---|---|---|
| 400 | Zod validation failed | `{ success: false, message: "Validation failed", errors: [{ field, message }] }` |
| 401 | No or bad token | `{ success: false, message: "Access Denied. No token provided." }` or `"Invalid or expired token"` |
| 403 | Wrong role | `{ success: false, message: "Forbidden: insufficient permissions" }` |
| 403 | Not your resource | `{ message: "Unauthorized or job not found." }` |
| 404 | Not found | `{ success: false, message }` |
| 409 | Conflict (duplicate email, already applied, bad state) | `{ success?: false, message }` |
| 429 | Rate limited | plain text, no JSON body |
| 500 | Unexpected | `{ success: false, message }` (some include an `error` string) |

### Rate limits

Per IP, 15-minute window:

- **auth limiter** (20 requests): register, login, verify-email, resend-verification, forgot-password, reset-password, public job board
- **write limiter** (60 requests): job writes, apply, forum post and comment

### Pagination

Paginated lists accept `page` (default 1) and `limit` and return:

```json
{ "pagination": { "page": 1, "pageSize": 20, "pageCount": 3, "total": 52 } }
```

Admin lists return `{ total, page, limit, pageCount }` next to the items instead.

## Enums

| Name | Values |
|---|---|
| Role | `professional`, `recruiter`, `admin` |
| VerificationStatus | `unverified`, `pending`, `verified` |
| JobStatus | `draft`, `active`, `closed` |
| JobType | `full_time`, `part_time`, `locum`, `contract` |
| WorkArrangement | `on_site`, `hybrid`, `remote` |
| EducationRequirement | `diploma`, `hnd`, `bachelors`, `masters`, `doctorate`, `other` |
| SalaryPeriod | `hourly`, `daily`, `monthly`, `yearly` |
| ApplicationStatus | `submitted`, `reviewing`, `shortlisted`, `rejected`, `hired`, `withdrawn` |

## Health

### `GET /health`

Public. `200 { success: true, database: "connected", timestamp }`; `500` with
`database: "disconnected"`.

## Auth

### `POST /auth/register/professional`

Public, auth limiter.

| Field | Type | Required | Rules |
|---|---|---|---|
| `email` | string | yes | valid email |
| `password` | string | yes | 8+ chars, at least one letter, one digit, one special character |
| `role` | `"professional"` | yes | must be exactly `"professional"` |
| `firstName`, `lastName` | string | yes | 2+ chars |
| `country`, `city` | string | no | |
| `phoneNumber` | string | no | E.164, for example `+2348012345678` |
| `specialization` | string | no | |
| `licenceNumber` | string | no | |
| `nyscCertUrl` | string | no | URL of an already-uploaded file (there is no upload endpoint) |

`201 { success, message, data: { userId, role } }`. Sends a verification email
(valid 24 hours). `400 "Validation failed"` with `errors` for bad input; `409`
if the email exists. Fields not listed (including `verificationStatus`) are
ignored: new professionals always start `unverified`.

### `POST /auth/register/recruiter`

Same as professional, with `role` exactly `"recruiter"` and:

| Field | Type | Required |
|---|---|---|
| `country`, `city` | string | yes |
| `institutionName`, `institutionType` | string | yes |
| `cacReg` | string | no |

Fields not listed (including `isVerified`) are ignored: new recruiters always
start unverified.

### `POST /auth/login`

Public, auth limiter. Body `{ email, password }`.

`200 { success, message, data: { token, token_expiry, role, username } }`.
`401 "Invalid credentials"`.

> `token_expiry` always says 24 hours from now, but the token expires after
> 1 hour by default. Decode the JWT `exp` claim instead.

### `POST /auth/logout`

Authenticated. `200 { success, message }`. Does nothing on the server; the
client deletes the token.

### `GET /auth/session`

Authenticated, any role. `200 data: { email, role, isVerified }`.

### `GET /auth/verify-email?token=&email=`

Public, auth limiter. The email link points to
`{CLIENT_BASE_URL}/verify-email?token=...&email=...`, so the **frontend owns
that page** and calls this endpoint with both query values.

`200 { message: "Email verified successfully. You can now log in." }`;
`400 { message: "Invalid or expired verification token." }`. **Shape varies.**

### `POST /auth/resend-verification`

Public, auth limiter. Body `{ email }`. `200 { message }`; `404` if no account;
`400` if already verified. **Shape varies.**

> Currently broken. See Known issues.

### `POST /auth/forgot-password`

Public, auth limiter. Body `{ email }`.

| Case | Status | Body |
|---|---|---|
| Account exists or not | 200 | `{ "success": true, "message": "If an account exists, a reset link has been sent." }` |
| Invalid email | 400 | `"Validation failed"` with `errors` |
| Unexpected error | 500 | `{ "success": false, "message": "Failed to process request." }` |

The response is identical whether or not the email has an account, so show the
same confirmation either way. When it does, the server emails a link valid for
**30 minutes**:

```text
{CLIENT_BASE_URL}/reset-password?token=<token>&email=<URL-encoded email>
```

A new request replaces any earlier link. The **frontend owns the
`/reset-password` page**: it reads `token` and `email` from the query string,
asks for the new password, and calls `POST /auth/reset-password`.

### `POST /auth/reset-password`

Public, auth limiter. Body `{ email, token, password }`, where `password`
follows the registration rules (8+ chars, at least one letter, one digit, one
special character).

| Case | Status | Body |
|---|---|---|
| Valid, unexpired token for that email | 200 | `{ "success": true, "message": "Password reset successful. You can now log in." }` |
| Wrong, used or expired token, or wrong email | 400 | `{ "success": false, "message": "Invalid or expired reset token." }` |
| Bad input (including a weak password) | 400 | `"Validation failed"` with `errors` |
| Unexpected error | 500 | `{ "success": false, "message": "Failed to reset password." }` |

Each link works once. After success, send the user to login. Existing login
tokens are not revoked; they expire on their own (1 hour by default).

### `POST /auth/generate-token`

Admin only. `200 data: { token, expiresIn: "7d" }`.

## Profile

### `GET /profile/me`

Authenticated. `200 data:`

```text
email, role, isVerified, firstName, lastName, country, city,
yearsOfExperience, specialization, institutionName, institutionType
```

Fields that don't apply to the role are `""` (or `undefined` for
`yearsOfExperience`).

### `GET /profile/:username`

Authenticated, any role. `200 data:` the same fields as `/me` plus `username`.
`404 "User profile not found"` when the username doesn't exist or has no
professional or recruiter profile (admins have none).

### `PATCH /profile/professional`

Professional only. Body: any of `firstName`, `lastName`, `phoneNumber`,
`country`, `city`, `specialization`, `yearsOfExperience` (int),
`licenceNumber`, `nyscCertUrl`. Updates the caller's own profile.

`200 { message, user }`. **Shape varies.**

### `PATCH /profile/recruiter`

Recruiter only. Body: any of `firstName`, `lastName`, `phoneNumber`,
`country`, `city`, `institutionName`, `institutionType`, `cacReg`.

`200 { message, user }`. **Shape varies.**

Both PATCHes validate with the same rules as registration (names 2+ chars,
E.164 `phoneNumber`, `yearsOfExperience` an integer >= 0) and return
`400 "Validation failed"` with `errors` for bad input. Fields not listed,
including `verificationStatus` and `isVerified`, are ignored.

## Jobs

### Job object

```text
id, recruiterId, jobTitle, status, country, city, jobType, workArrangement,
educationRequirements, requiredExperience (int years), requiredSkills (string[]),
certifications (string[]), salaryMin, salaryMax (decimal, may be a string),
salaryCurrency (default "NGN"), salaryPeriod, jobDescription, responsibility,
applicationDeadline, aiMatchingEnabled, publishedAt, closedAt, createdAt, updatedAt
```

List and detail responses add
`recruiter: { institutionName, institutionType, country, city, isVerified }`
(detail also adds `id`, `firstName`, `lastName`).

### Recruiter endpoints

All require role `recruiter` and only act on the caller's own jobs.

#### `POST /jobs`

Write limiter.

| Field | Type | Required | Rules / default |
|---|---|---|---|
| `jobTitle` | string | yes | 3+ chars |
| `status` | JobStatus | no | default `draft`; `active` publishes immediately |
| `country`, `city` | string | yes | 2+ chars |
| `jobType` | JobType | no | default `full_time` |
| `workArrangement` | WorkArrangement | no | default `on_site` |
| `educationRequirements` | EducationRequirement | no | default `bachelors` |
| `requiredExperience` | int | yes | >= 0 |
| `requiredSkills` | string[] | yes | at least one |
| `certifications` | string[] | no | default `[]` |
| `salaryMin`, `salaryMax` | number | no | >= 0; max >= min |
| `salaryCurrency` | string | no | default `NGN` |
| `salaryPeriod` | SalaryPeriod | no | |
| `jobDescription` | string | yes | 20+ chars |
| `responsibility` | string | yes | 10+ chars |
| `applicationDeadline` | ISO datetime or null | no | |
| `aiMatchingEnabled` | boolean | no | default `false` |

`201 { success, message, data: Job }`.

#### `GET /jobs/mine`

`200 data: [{ id, jobTitle, status, jobType, workArrangement,
requiredExperience, applicationDeadline, publishedAt, createdAt,
applicantCounts: { total, submitted, reviewing, shortlisted, hired, rejected } }]`.
Not paginated. (A `state` key is also present but always undefined.)

#### `PUT /jobs/:jobId`

Write limiter. Any subset of the create fields. `200 { message, job }`.
**Shape varies.**

#### `PATCH /jobs/:jobId/publish`

Write limiter. Sets `status: active` and `publishedAt`. `200 data: Job`.

#### `PATCH /jobs/:jobId/close`

Write limiter. Only from `active`, otherwise `409`. `200 data: Job`.

#### `PATCH /jobs/:jobId/ai-toggle`

Write limiter. Body `{ enabled: boolean }`. `200 { message, job }`.
**Shape varies.**

#### `GET /jobs/:jobId/applicants`

`200 data: { applications: [{ id, jobId, professionalId, status, createdAt,
updatedAt, professional: { id, firstName, lastName, specialization,
yearsOfExperience, country, city, verificationStatus, user: { email, username },
experiences: [...] } }] }`.

#### `PATCH /jobs/applications/:applicationId/status`

Body `{ status }`, one of `reviewing`, `shortlisted`, `rejected`, `hired`.
Allowed transitions:

| From | To |
|---|---|
| `submitted` | `reviewing`, `rejected` |
| `reviewing` | `shortlisted`, `rejected` |
| `shortlisted` | `hired`, `rejected` |
| `hired`, `rejected`, `withdrawn` | none |

`200 data: { id, jobId, professionalId, status, createdAt, updatedAt }`;
`400` for a disallowed transition; `404`; `403`.

#### `GET /jobs/:jobId/matches`

`400` when AI matching is off for the job. `200 { matches: [{ id, jobId,
professionalId, score (0-100), reasons, createdAt, updatedAt, professional: {
id, firstName, lastName, specialization, yearsOfExperience, country, city,
verificationStatus } }] }`, highest score first. **Shape varies.**

> Always empty for now: nothing computes matches yet (backend item 18).

### Professional endpoints

#### `GET /jobs`

Role `professional`. Active jobs only, newest first. Query: `search`,
`title`, `jobType`, `workArrangement`, `educationRequirements`, `page`,
`limit` (max 50).

`200 data: { jobs: Job[], pagination }`.

> Don't send `search` or `state` yet. See Known issues.

#### `GET /jobs/recommended`

Role `professional`. Active jobs whose title contains the professional's
specialization (all active jobs if none is set). Same query and response as
`GET /jobs`.

#### `GET /jobs/:jobId`

Any authenticated role. `200 data: { job: Job, application }`, where
`application` is `{ id, status, createdAt }` if the caller is a professional
who applied, otherwise `null`. `404` if not found.

#### `POST /jobs/:jobId/apply`

Role `professional`, write limiter. No body. `201 { message, application }`
(**shape varies**); `400` if the job isn't active; `409` if already applied.

## Forum

Post author objects look like
`author: { role, professional: { firstName, lastName, country, city, specialization } | null }`.
Recruiter authors have `professional: null`.

### `GET /forum/posts`

Public. `200 data: [{ id, title, content, authorId, createdAt, updatedAt,
author, _count: { comments } }]`, newest first. Not paginated.

### `GET /forum/posts/:id`

Public. Post plus `comments: [{ id, content, postId, authorId, createdAt,
author }]`, oldest first. `404` if not found.

### `POST /forum/posts`

Role `professional`, write limiter. Body `{ title (3-150 chars), content (10+
chars) }`. `201 data: Post`.

### `POST /forum/posts/:postId/comments`

Any authenticated role, write limiter. Body `{ content (1-1000 chars) }`.
`201 data: Comment`; `404` if the post doesn't exist.

> Validation runs before auth on forum writes, so an unauthenticated request
> with a bad body gets 400 rather than 401.

Editing and deleting posts and comments are not available yet (backend item 15).

## Admin

All admin-only, except as noted.

- `GET /admin/professionals?page&limit` - `data: { professionals, total, page, limit, pageCount }`.
- `GET /admin/professionals/:professionalId/experience` - `data: ProfessionalExperience[]`, newest first.
- `GET /admin/jobs?page&limit` - `data: { jobs, total, page, limit, pageCount }`.

## Public

### `GET /public/job-board?search=&page=&limit=`

No auth, auth limiter. External job listings (from MongoDB), title search by
`search` (case-insensitive).

`200 { success, data: { jobs, pagination: { page, pageSize } } }`. Each job:
`job_id, job_title, employer_name, job_apply_link, job_city, job_country,
job_employment_type, job_is_remote, job_min_salary, job_max_salary,
job_salary_currency, job_salary_period, job_posted_at, search_role`
(snake_case, unlike the rest of the API). Link out with `job_apply_link`.

> `page` and `limit` are ignored: every match is returned.

## Not built yet

| Capability | Backend item |
|---|---|
| Forum edit and delete | 15 |
| Admin verification of professionals and recruiters | 16 |
| Mentorship | 17 |
| Computed job matches | 18 |
| Notifications | 19 |
| File uploads (certificates, avatars) | not planned yet |
| Professional experience create/edit | not planned yet |
| Withdrawing an application | not planned yet |

## Known issues

Backend item 12b (consistent response shape) owns the shape issue; the rest
are open bugs. Don't build workarounds that depend on the broken behaviour.

1. **`POST /auth/resend-verification` emails a broken link.** The new token is not generated correctly.
2. **`GET /jobs` with `search` or `state` returns 500.** Use `title` for text search until fixed.
3. **`GET /jobs/recommended` ignores location.** Only specialization is used.
4. **Email verification is not enforced.** Unverified users can use every endpoint. Use `isVerified` from `/profile/me` or `/auth/session` for any UI nudges.
5. **`token_expiry` in the login response is wrong.** Use the JWT `exp` claim.
6. **Response shapes vary.** Endpoints marked "shape varies" omit `success`/`data`.
