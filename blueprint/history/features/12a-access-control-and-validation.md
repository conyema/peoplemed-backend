# Feature: Access control and validation

**From build-plan:** feature 12a
**Build attempt:** 1
**Branch:** feature/access-control-and-validation
**Status:** verified

## Goal

Close the trust-boundary holes in the live API before it goes up at
api.peoplemed.ng: every admin route requires an admin, the JWT secret has no
insecure fallback, role checks work, registration and profile updates are
validated server-side, users cannot mark themselves verified, and clients
never see internal error messages.

## Requirements

Recorded decisions that apply (copied word for word from
`blueprint/context/decisions.md`):

- [12] Split item 12: 12a now, 12b later. 12a Access control and validation; 12b Consistent response shape, a contract change done with the frontend.
- [all] Feature branches start from and merge back into main, after catching main up to demo-mvp-mysql
- [all] backend goes on cPanel too

The requirements source (`docs/peoplemed.md`) has no line specific to this
feature. Its trust promise ("A trusted, two-sided network") is why
self-set verification must be impossible.

## In scope

- Startup refuses to run without `JWT_SECRET`; remove the `"secret"` fallback.
- `GET /v1/admin/professionals` requires an admin token.
- `GET /v1/profile/:username` works: fix the array `authorize` call, read the
  right route parameter, return 404 for an unknown username.
- Registration (`/auth/register/professional`, `/auth/register/recruiter`)
  actually runs its Zod validation.
- Profile updates (`PATCH /profile/professional`, `PATCH /profile/recruiter`)
  are validated.
- Users cannot set `verificationStatus` (professional) or `isVerified`
  (recruiter) through registration or profile updates.
- No response body contains `error.message`; login no longer debug-logs the
  full user record (password and token hashes).
- `docs/api.md` updated to match, and copied to `peoplemed-frontend/docs/api.md`.

## Out of scope

- Making every response use `{ success, message, data, error }` (item 12b).
  Shapes stay as they are, except that the leaked `error` strings are removed.
- The broken resend-verification token and `GET /jobs` `search`/`state` 500
  (functional bugs; use `/fix`).
- Enforcing email verification on routes (`requireEmailVerification`): a
  product decision not yet made.
- Admin verification workflow (item 16), password reset (item 13), tests
  (item 14).
- Reordering validate/auth middleware on forum writes.
- Rate-limit response bodies (item 12b).

## Build loop

- Branch `feature/access-control-and-validation` from `main` (now equal to
  `demo-mvp-mysql`); `/complete` merges it back into `main`.
- `workflow.stepReview` is `feature`: build all steps, then review the whole
  feature once.
- `workflow.checkpointCommits` is `disabled`: no per-step commits. `/complete`
  creates the single feature commit.
- No test runner exists (`npm test` is the npm placeholder). Verify each step by
  running `npm run dev` against the local MySQL (`npm run docker:dev-db`) and
  calling the endpoints with curl; record request and response as evidence.

## Build steps

- [x] **1. Required JWT secret.** In `src/index.js`, before `app.listen`, exit
  with a clear error when `process.env.JWT_SECRET` is missing or empty. In
  `src/middleware/auth.js`, use `process.env.JWT_SECRET` with no fallback.
  **Done when:** `npm start` with `JWT_SECRET` unset prints an error naming
  `JWT_SECRET` and exits with a non-zero code; with it set, `GET /v1/health`
  returns 200 and login plus an authenticated call still work.

- [x] **2. Admin route and profile lookup.** In
  `src/api/admin/admin.route.js`, add `authJWT, authorize("admin")` to
  `GET /professionals`. In `src/api/profile/profile.route.js`, change
  `authorize(["professional", "recruiter", "admin"])` to
  `authorize("professional", "recruiter", "admin")`. In
  `getPublicProfile` (`src/api/profile/profile.controller.js`), read
  `req.params.username` and return 404 `"User profile not found"` when no user
  or no profile exists.
  **Done when:** `GET /v1/admin/professionals` returns 401 with no token, 403
  with a professional token, 200 with an admin token;
  `GET /v1/profile/<existing username>` returns 200 with that `username` for a
  professional, recruiter and admin caller; an unknown username returns 404.

- [x] **3. Registration validation.** In `src/lib/schemas/schemas.js`:
  - `professionalSchema`: `role` accepts only `"professional"`; `firstName`
    and `lastName` required (2+ chars); remove `verificationStatus`.
  - `recruiterSchema`: `role` accepts only `"recruiter"`; `firstName` and
    `lastName` required (2+ chars); remove `isVerified`.
  - Export them for `validate` as `{ body: ... }` and use them that way in
    `src/api/auth/auth.route.js`.
  Zod strips unknown keys, so `verificationStatus`/`isVerified` sent by a
  client never reach Prisma.
  **Done when:** `POST /v1/auth/register/professional` returns 400
  `"Validation failed"` for a weak password, a missing `firstName`, a
  non-E.164 `phoneNumber`, and `role: "recruiter"`; a valid body sent with
  `verificationStatus: "verified"` returns 201 and the stored professional is
  `unverified` (checked through `GET /v1/admin/professionals`); the recruiter
  endpoint behaves the same way and a body with `isVerified: true` stores
  `isVerified: false` (checked with a database query or Prisma Studio).

- [x] **4. Profile update validation.** In `src/lib/schemas/profile.schema.js`,
  remove `verificationStatus` from `professionalBodySchema`, and make
  `updateProfessionalSchema` and `updateRecruiterSchema` body-only (drop the
  unused `userName` params). Wire them into `src/api/profile/profile.route.js`
  with `validate(...)` after `authorize`.
  **Done when:** `PATCH /v1/profile/professional` with
  `{ "verificationStatus": "verified" }` returns 200 and the stored value is
  unchanged; `{ "yearsOfExperience": -1 }` and `{ "phoneNumber": "0803" }`
  return 400 `"Validation failed"`; a valid change (for example `city`) is
  saved; `PATCH /v1/profile/recruiter` with `{ "isVerified": true }` leaves
  `isVerified` false.

- [x] **5. No leaked errors, docs.** Remove `error: error.message` from the six
  responses in `auth.controller.js` (verify-email, resend-verification),
  `job.controller.js` (createJob, updateJob) and `profile.controller.js`
  (both updates), keeping each status and `message` and logging with
  `debug(error)`. Remove `debug(user)` from `login`. Update `docs/api.md`:
  registration fields (names required, role per endpoint), profile PATCH
  validation, and remove Known issues 1, 2 and 3. Copy it to
  `peoplemed-frontend/docs/api.md` (no commit in that repo).
  **Done when:** searching `src/api` finds no `error.message` in a response
  body; a forced failure (for example `PUT /v1/jobs/<id>` with a bad payload
  that Prisma rejects) returns the generic message only; both copies of
  `docs/api.md` are identical.

## Files / areas

- `src/index.js`
- `src/middleware/auth.js`
- `src/api/admin/admin.route.js`
- `src/api/profile/profile.route.js`, `src/api/profile/profile.controller.js`
- `src/api/auth/auth.route.js`, `src/api/auth/auth.controller.js`
- `src/api/job/job.controller.js`
- `src/lib/schemas/schemas.js`, `src/lib/schemas/profile.schema.js`
- `docs/api.md`, `peoplemed-frontend/docs/api.md`

## Data / contracts

No schema or migration changes.

Contract changes the frontend will see (all documented in `docs/api.md`):

| Endpoint | Before | After |
|---|---|---|
| `POST /auth/register/professional` | No validation | 400 `{ success: false, message: "Validation failed", errors: [{ field, message }] }` on bad input; `role` must be `"professional"`; `firstName`, `lastName` required; `phoneNumber` must be E.164 |
| `POST /auth/register/recruiter` | No validation | Same, with `role` `"recruiter"` and `country`, `city`, `institutionName`, `institutionType` required |
| `PATCH /profile/professional`, `/profile/recruiter` | Any field accepted | Same 400 shape on bad input; unknown and verification fields silently dropped |
| `GET /profile/:username` | Always 403 | 200 with profile, 404 when not found |
| `GET /admin/professionals` | Public | 401 / 403 unless admin |
| Six error responses | Included `error: "<internal message>"` | `error` field removed; status and `message` unchanged |

Unknown request fields are stripped (Zod's default), not rejected, so a
frontend that still sends `verificationStatus` keeps working.

The server must have `JWT_SECRET` set in cPanel's Node.js app environment, or
it will not start.

## Testing

No test command is declared in `AGENTS.md`, so the unit-test gate does not
apply. Evidence for each step is the curl request and response (and a database
check where named) against `npm run dev` with local MySQL. Do not claim
production or cPanel behavior that was not run.

## Notes for the AI

- An admin account comes from `SUPER_ADMIN_EMAIL=<email> node
  src/lib/config/create-super-admin.js` (prints a generated password), or an
  existing local admin. Use admin tokens only for the admin checks.
- Prisma requires `firstName` and `lastName` on both profile models; today a
  registration without them fails with a 500, so making them required turns
  that into a 400 and changes no successful flow.
- `validate` only reads `schema.body`, `schema.params` and `schema.query`. Passing
  a bare `z.object` is why registration was never validated.
- `authorize(...allowRoles)` uses rest parameters; never pass an array.
- Tokens issued before this change stay valid as long as `JWT_SECRET` is
  unchanged.
- Keep the existing response shapes; reshaping is item 12b.
- Follow `blueprint/context/coding-standards.md` (Routes and Middleware,
  Validation, Authorization and Ownership, Responses and Error Handling).

## Verification evidence

- No `Verify`, build, lint or test command is declared in `AGENTS.md`; no automated gate exists to run.
- Step 1: `JWT_SECRET= node src/index.js` printed `JWT_SECRET is not set. Refusing to start.` and exited 1.
- Steps 1-5: 33 of 33 live checks passed against `npm run dev` on localhost:5000 with Docker MySQL (script: registration, admin route, profile lookup, profile PATCH, forced DB errors), including database reads confirming `verificationStatus` stays `unverified` and `isVerified` stays false.
- Extra fix required by step 4: removed a duplicate `import { z }` in `src/lib/schemas/profile.schema.js` that made the module unloadable.
- `docs/api.md` copied to `peoplemed-frontend/docs/api.md`; files identical.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":10535,"specSha256":"b857535b2cd5725887ecea92f17fdc4e661b9e2539a0ed866c65d46075bf864c","branch":"refs/heads/feature/access-control-and-validation","head":"b5b3f1d23722ec7c1da77a891bafc14e9f836b4e","baseRef":"refs/heads/main","baseCommit":"bf477c9b70f469b1c5ac2c1ce3fe8d228e63cae7","sourceTree":"66471a15feb764b55f80550adff94c68ea1e6737","landing":"local-merge","absentOptional":[]} -->

## Independent review

**Status:** passed
**Target commit:** b5b3f1d23722ec7c1da77a891bafc14e9f836b4e
**Base commit:** bf477c9b70f469b1c5ac2c1ce3fe8d228e63cae7
**Base ref:** main
**Spec hash:** b857535b2cd5725887ecea92f17fdc4e661b9e2539a0ed866c65d46075bf864c
**Prepared by:** claude
**Builder model:** claude-opus-5-5
**Requested reviewer:** claude
**Requested model:** runtime default (exact model not known until reviewer starts)
**Requested execution:** automatic
**Requested at:** 2026-12-22T01:58:57Z
**Workflow:** regular
**Check required:** no
**Reviewer adapter:** claude
**Reviewer model:** claude-opus-5-5
**Reviewer context:** fresh subagent
**Actual execution:** automatic
**Reviewed at:** 2026-12-22T02:00:16Z
**Scope:** current
**Lenses:** quality, security, performance, tests
**Verdict:** passed
**Check result:** not-required

### Handoff

Review the active spec and the complete `bf477c9b70f469b1c5ac2c1ce3fe8d228e63cae7..b5b3f1d23722ec7c1da77a891bafc14e9f836b4e` delta in a fresh
session or isolated subagent without the builder conversation. Run all Audit lenses from scratch.
Run Check when required above. Do not edit product code, accept findings, or
reuse the existing findings as the review scope.

### Commands

- `git rev-parse HEAD`: pass (equals Target commit)
- `git merge-base main HEAD`: pass (equals Base commit)
- `sha256sum blueprint/context/current-feature.md`: pass (equals Spec hash)
- `git status --porcelain=v1 -uall`: pass (only `blueprint/context/review.md` differs)
- `git diff bf477c9..b5b3f1d`: pass (14 files reviewed)
- `node --check` on the 10 changed or caller JS files: pass
- Verify, build, lint and test commands: unavailable (none declared in AGENTS.md)

### Evidence

- Admin: `GET /admin/professionals` now has `authJWT, authorize("admin")` (src/api/admin/admin.route.js:22); every admin route is now gated.
- JWT: `"secret"` fallback removed (src/middleware/auth.js:11); startup exits when `JWT_SECRET` is unset (src/index.js:8); no other fallback found in `src`.
- Registration: schemas exported as `{ body }` and wired via `validate` (src/api/auth/auth.route.js:35-47); `role` is a per-endpoint literal, names required, verification fields removed, so the `...profileData` spread in auth.dao.js:34 only receives schema keys.
- Profile PATCH: `validate(update*Schema)` runs after `authorize`; partial body schemas hold no verification or ownership fields; `data: req.body` now receives only stripped, validated keys that exist on the Prisma models.
- Profile lookup: reads `req.params.username`, 404 for missing user or profile, `authorize` uses rest args (src/api/profile/profile.route.js:32-37).
- Errors: no `error.message` left in any response body under `src/api`; `debug(user)` removed from login.
- `docs/api.md` matches the delta; the frontend copy has identical content (differs only in CRLF line endings).

### Findings

- F-01 [P2] open - profile lookup by username returns any user's email to every authenticated caller (needs a product decision)

### Remaining risk

- No Verify, build, lint or test command is declared in AGENTS.md; none could run. The builder's 33 live curl checks are recorded in the spec but were not re-run by this reviewer (Check not required; no server started).
- No unit test runner exists (build plan item 14), so the new Zod schemas have no automated tests.
- `yearsOfExperience` uses `z.coerce.number()`, so `null`, `""` or `true` in a professional PATCH coerce to 0 or 1 instead of returning 400; not re-verified at runtime.
- Behaviour on cPanel (JWT_SECRET set in the Node.js app environment) was not exercised.

## Try it now

Run or do:

```bash
curl -s -w "  [%{http_code}]\n" http://localhost:5000/v1/admin/professionals
```

Expected:

```text
{"success":false,"message":"Access Denied. No token provided."}  [401]
```

This proves: the admin professionals list, previously public, now refuses unauthenticated callers.
