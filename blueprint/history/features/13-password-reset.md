# Feature: Password reset

**From build-plan:** feature 13
**Build attempt:** 1
**Branch:** feature/password-reset
**Status:** verified

## Goal

Let a user who forgot their password request a reset link by email and set a
new password with it, using the existing hashed `passwordResetToken` and
`passwordResetExpires` fields on `User`, without revealing whether an email
address has an account.

## Requirements

Recorded decisions that apply (copied word for word from
`blueprint/context/decisions.md`):

- [4, 13, 19] nodemailer is primary others are options incase of a switch
- [all] Feature branches start from and merge back into main, after catching main up to demo-mvp-mysql

The requirements source (`docs/peoplemed.md`) has no line about password
reset.

## In scope

- `POST /v1/auth/forgot-password`: takes an email; when an account exists,
  stores a new hashed reset token valid for 30 minutes and emails a reset link
  through Nodemailer. Always returns the same 200 response.
- `POST /v1/auth/reset-password`: takes email, token and a new password;
  replaces the password and consumes the token, or rejects an invalid or
  expired token.
- A `sendPasswordResetEmail` helper in the mailer, using the existing
  `resetPasswordHtml` template.
- `docs/api.md` documents both endpoints and the frontend reset page; copied to
  `peoplemed-frontend/docs/api.md`.

## Out of scope

- Revoking JWTs issued before the reset. Tokens are stateless and expire after
  1 hour; there is no revocation mechanism and this feature adds none.
- Changing a password while signed in (no "change password" endpoint).
- A confirmation email after a successful reset.
- Marking the email verified because a reset link was used.
- Lowercasing or normalizing emails (registration and login don't either).
- The frontend reset page itself (the frontend agent builds it from
  `docs/api.md`).
- The broken resend-verification token bug (use `/fix`).

## Build loop

- Branch `feature/password-reset` from `main`; `/complete` squash-merges it
  back into `main`.
- `workflow.stepReview` is `feature`: build all steps, then review the whole
  feature once.
- `workflow.checkpointCommits` is `disabled`: no per-step commits. `/complete`
  creates the single feature commit.
- No test runner exists. Verify each step against `npm run dev` on
  localhost:5000 with the local Docker MySQL, using curl or a script, and
  record request and response as evidence.

## Build steps

- [x] **1. Shared password rule and reset schemas.** In
  `src/lib/schemas/schemas.js`, move the registration password rule (8+
  characters, at least one letter, one digit, one special character, trimmed)
  into one shared constant and use it in both registration schemas. Keep the
  existing `passwordResetSchema` (`{ body: { email } }`) for the request, and add
  `confirmPasswordResetSchema` with `email` (valid email), `token` (non-empty
  string) and `password` (the shared rule).
  **Done when:** registration still rejects a weak password with 400
  `"Validation failed"` and accepts a strong one, as in feature 12a.

- [x] **2. Request a reset.** Add `sendPasswordResetEmail(email, plainToken)`
  to `src/lib/mailer.js`. It builds
  `${CLIENT_BASE_URL}/reset-password?token=<plainToken>&email=<URL-encoded email>`
  and sends `resetPasswordHtml(resetUrl, 30)` with the same `from` and `replyTo`
  as the verification email, subject `"Reset Your Password - Peoplemed"`.
  Rewrite `requestPasswordReset` in `src/api/auth/auth.controller.js`:
  - Await `generateSecureToken()`; store the hash in `passwordResetToken` and
    now plus 30 minutes in `passwordResetExpires`. A new request replaces any
    earlier token.
  - Send the email without awaiting it; log a send failure with `debug`.
  - Respond `200 { success: true, message: "If an account exists, a reset link has been sent." }`
    whether or not the account exists. An unexpected error returns
    `500 { success: false, message: "Failed to process request." }`.
  Wire `POST /forgot-password` in `src/api/auth/auth.route.js` with
  `authLimiter` and `validate(passwordResetSchema)`.
  **Done when:** for an existing account, the response is exactly the 200 body
  above and the database holds a 64-character hex `passwordResetToken` and a
  `passwordResetExpires` about 30 minutes ahead; for an unknown email the
  response is byte-for-byte the same and nothing is written; an invalid email
  returns 400 `"Validation failed"`.

- [x] **3. Confirm the reset.** Add `confirmPasswordReset` to the auth
  controller:
  - Hash the submitted token with SHA-256, then in one
    `prisma.user.updateMany` whose `where` matches `email`, the hashed token and
    `passwordResetExpires > now`, set the bcrypt hash (cost 10, as in
    registration) of the new password and clear both reset fields.
  - If exactly one row changed, respond
    `200 { success: true, message: "Password reset successful. You can now log in." }`.
  - Otherwise respond
    `400 { success: false, message: "Invalid or expired reset token." }`.
  - An unexpected error returns
    `500 { success: false, message: "Failed to reset password." }`.
  Wire `POST /reset-password` with `authLimiter` and
  `validate(confirmPasswordResetSchema)`.
  **Done when:** with a valid token, the response is the 200 body above, login
  with the new password succeeds and the old password returns 401; using the
  same token again returns the 400 body above; a wrong token, a token for a
  different email, and an expired token (expiry set in the past in the
  database) each return that 400; a weak new password returns 400
  `"Validation failed"`.

- [x] **4. API contract.** Remove the remaining `CLIENT_URL` link building:
  the old reset handler's link (replaced in step 2) and the unused `verifyUrl`
  variable in `register` (the mailer already builds the real link from
  `CLIENT_BASE_URL`). In `docs/api.md`, add
  both endpoints under Auth, with the frontend page
  `/reset-password?token=&email=` that calls `POST /auth/reset-password`, and
  remove "Password reset (request and confirm)" from "Not built yet". Copy the
  file to `peoplemed-frontend/docs/api.md` (no commit in that repo).
  **Done when:** searching `src` finds no `CLIENT_URL`; both copies of
  `docs/api.md` are identical and document the request body, responses and
  link format above.

## Files / areas

- `src/lib/schemas/schemas.js`
- `src/lib/mailer.js` (uses `resetPasswordHtml` from `src/lib/emailTemplates.js`)
- `src/api/auth/auth.controller.js`, `src/api/auth/auth.route.js`
- `docs/api.md`, `peoplemed-frontend/docs/api.md`

## Data / contracts

No schema or migration changes. Uses existing `User` fields:

| Field | Value |
|---|---|
| `passwordResetToken` | SHA-256 hex of a 32-byte random token from `generateSecureToken`; never the plain token |
| `passwordResetExpires` | Request time plus 30 minutes |
| `password` | bcrypt hash, cost 10 |

Both fields are cleared to `null` when the token is used. The plain token exists
only in the email link.

### `POST /v1/auth/forgot-password`

Public, `authLimiter`. Body `{ "email": string }`.

| Case | Status | Body |
|---|---|---|
| Account exists or not | 200 | `{ "success": true, "message": "If an account exists, a reset link has been sent." }` |
| Invalid email | 400 | `{ "success": false, "message": "Validation failed", "errors": [{ field, message }] }` |
| Unexpected error | 500 | `{ "success": false, "message": "Failed to process request." }` |

Email link: `{CLIENT_BASE_URL}/reset-password?token=<plain token>&email=<URL-encoded email>`,
matching the existing verify-email link pattern.

### `POST /v1/auth/reset-password`

Public, `authLimiter`. Body `{ "email": string, "token": string, "password": string }`,
with the password rules of registration.

| Case | Status | Body |
|---|---|---|
| Valid, unexpired token for that email | 200 | `{ "success": true, "message": "Password reset successful. You can now log in." }` |
| Wrong, used or expired token, or wrong email | 400 | `{ "success": false, "message": "Invalid or expired reset token." }` |
| Bad input | 400 | `"Validation failed"` shape above |
| Unexpected error | 500 | `{ "success": false, "message": "Failed to reset password." }` |

New endpoints use `{ success, message }` from the start, so item 12b has
nothing to reshape here.

## Testing

No test command is declared in `AGENTS.md`, so the unit-test gate does not
apply. Evidence is curl or script requests against `npm run dev` with local
MySQL, plus database reads for stored token state.

Because the plain token only travels by email, the confirm checks seed a known
token: generate a random plain token in the check script, store its SHA-256 and
an expiry directly with Prisma, then call `POST /auth/reset-password`. Email
delivery is observed only if the user requests a reset for an inbox they own;
otherwise record it as not observed. Do not send reset emails to real
third-party addresses.

## Notes for the AI

- `generateSecureToken` in `src/lib/util.js` is `async`; always await it.
- The `updateMany` with the token and expiry in its `where` makes the token
  single-use even when two confirm requests race: only one can match.
- Don't await the email send in `forgot-password`, so existing and unknown
  accounts take similar time and an SMTP outage doesn't change the response.
- The old `requestPasswordReset` returns `success: false` for an unknown email
  and puts `id=<user id>` in the link. Both go away in the rewrite.
- Reuse the 12a test accounts or register new `@example.test` ones.
- Follow `blueprint/context/coding-standards.md` (Validation, Authorization and
  Ownership, Responses and Error Handling, Email).

## Verification evidence

- No `Verify`, build, lint or test command is declared in `AGENTS.md`; no automated gate exists to run. `node --check` passed on the four changed source files and the app module graph loads.
- Steps 1-3: 17 of 17 live checks passed against `npm run dev` on localhost:5000 with Docker MySQL, using `@example.test` accounts: weak/strong registration; forgot-password exact 200 body for existing and unknown emails, 64-hex token and 30.00-minute expiry stored, nothing written for unknown, 400 for invalid email; reset with weak password, wrong token, other email, expired token and reused token all rejected; valid reset returns 200, clears both fields, new password logs in and old password returns 401.
- Confirm checks seeded known tokens directly in the database; real email delivery was not observed (no inbox owned by the user was used).
- Step 4: no `CLIENT_URL` left in `src`; `docs/api.md` updated and copied to `peoplemed-frontend/docs/api.md`, files identical.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":10695,"specSha256":"0e8804812435336c478eac5056dfb07e57ec0573a578949d2720cf3027f95b7b","branch":"refs/heads/feature/password-reset","head":"556cc345fca00fb80ceb2d1601b209c5d725c059","baseRef":"refs/heads/main","baseCommit":"88ddd748709f39cd998c21f87f34f1e3582e3f34","sourceTree":"03b115c12860bbe166c35c75900fe1a8a67f0008","landing":"local-merge","absentOptional":[]} -->

## Independent review

**Status:** passed
**Target commit:** 556cc345fca00fb80ceb2d1601b209c5d725c059
**Base commit:** 88ddd748709f39cd998c21f87f34f1e3582e3f34
**Base ref:** main
**Spec hash:** 0e8804812435336c478eac5056dfb07e57ec0573a578949d2720cf3027f95b7b
**Prepared by:** claude
**Builder model:** claude-opus-5-5
**Requested reviewer:** claude
**Requested model:** runtime default (exact model not known until reviewer starts)
**Requested execution:** automatic
**Requested at:** 2026-12-22T04:39:51Z
**Workflow:** regular
**Check required:** no
**Reviewer adapter:** claude
**Reviewer model:** claude-opus-5-5
**Reviewer context:** fresh subagent
**Actual execution:** automatic
**Reviewed at:** 2026-12-22T04:41:40Z
**Scope:** current
**Lenses:** quality, security, performance, tests
**Verdict:** passed
**Check result:** not-required

### Handoff

Review the active spec and the complete `88ddd748709f39cd998c21f87f34f1e3582e3f34..556cc345fca00fb80ceb2d1601b209c5d725c059` delta in a fresh
session or isolated subagent without the builder conversation. Run all Audit lenses from scratch.
Run Check when required above. Do not edit product code, accept findings, or
reuse the existing findings as the review scope.

### Commands

- `git rev-parse HEAD`: pass (equals Target commit)
- `git merge-base main HEAD`: pass (equals Base commit)
- `sha256sum blueprint/context/current-feature.md`: pass (equals Spec hash; spec is tracked)
- `git status --porcelain --untracked-files=all`: pass (only blueprint/context/review.md differs)
- `git diff 88ddd74..556cc34 -- src docs`: pass (full delta reviewed)
- `node --check` on auth.controller.js, auth.route.js, mailer.js, schemas.js: pass
- `grep -rn CLIENT_URL src`: pass (no matches)
- Verify, build, lint and test commands: unavailable (none declared in AGENTS.md)

### Evidence

- forgot-password returns the same 200 body for known and unknown emails; token is generated with awaited `generateSecureToken`, only the SHA-256 is stored, expiry 30 minutes, email send not awaited (auth.controller.js:313-350).
- reset-password hashes the token and does one `updateMany` matching email, token hash and `passwordResetExpires > now`, clearing both fields; `count !== 1` returns 400, so the token is single-use under races (auth.controller.js:356-398).
- Both routes use `authLimiter` and `validate(...)`; validator replaces `req.body` with parsed data (src/middleware/validator.js).
- Shared `passwordRule` is reused by both registration schemas and `confirmPasswordResetSchema`; behaviour unchanged for registration.
- Reset link uses `CLIENT_BASE_URL`, hex token and `encodeURIComponent(email)`; no HTML injection path into `resetPasswordHtml`.
- Responses never include password or token fields; 500 paths return generic messages and log with `debug`.
- docs/api.md documents both endpoints, link format and limiter, and drops the "Not built yet" row; no em dashes introduced.

### Findings

- F-02 [P3] open: unused imports left in auth.controller.js
- F-03 [P3] open: reset handlers query Prisma from the controller instead of the auth DAO
- F-01 (existing, P2) not re-examined; outside this delta

### Remaining risk

- Verify, build, lint and test commands are unavailable (none declared in AGENTS.md); no automated test coverage for the new schema or handlers.
- Check not required and not run; no live server, database or SMTP evidence was gathered by the reviewer (relies on the builder's recorded evidence).
- Real reset-email delivery and rendering were not observed.
- `peoplemed-frontend/docs/api.md` is outside this repository and was not compared.
- Password `.trim()` applies on reset and registration but not on login (pre-existing behaviour shared with registration).
- Dashboard run-state helper not invoked: the reviewer was limited to writing findings.md and review.md.

## Try it now

Run or do:

```bash
curl -s -w "  [%{http_code}]\n" -X POST -H "Content-Type: application/json" -d '{"email":"nobody@example.test"}' http://localhost:5000/v1/auth/forgot-password
```

Expected:

```text
{"success":true,"message":"If an account exists, a reset link has been sent."}  [200]
```

This proves: forgot-password answers with the same generic 200 for an unknown email, so it does not reveal which accounts exist.
