# Feature: Unit test runner

**From build-plan:** feature 14
**Build attempt:** 1
**Branch:** feature/unit-test-runner
**Status:** verified

## Goal

Give the project a working `npm test` that runs real unit tests, and seed it
with first tests for the Zod validators and the pure helpers. Declaring the
`Test` command in `AGENTS.md` turns tests into a gate for logic-bearing steps
in every later feature, as defined in `coding-standards.md` (Testing).

## Requirements

- [all] cPanel Node.js version: 22.24.0 (the one i use currently)
- [14] Empty suite: Accept and reword. Keep `node --test` as is; change the standard to: the summary must show a non-zero test count.
- [14] Prisma mock: Assign in the test. The test replaces `prisma.user.findUnique` with a fake and puts the original back after each test; util.js stays untouched.

Build-plan line (item 14): "add a runner and first tests for validators and pure helpers".

`docs/peoplemed.md` has no lines about testing.

## In scope

- Use Node's built-in test runner (`node:test` with `node:assert/strict`). It
  ships with Node 22, so it adds no dependency.
- Replace the placeholder `test` script in `package.json` with one that runs
  every `test/**/*.test.js` file.
- First tests, under `test/`:
  - **Validators** from `src/lib/schemas/schemas.js`: the shared password rule
    as used by the registration and `confirmPasswordResetSchema` body schemas;
    the per-endpoint `role` literal; unknown keys such as `verificationStatus`
    and `isVerified` stripped; required names; `signInSchema` and
    `passwordResetSchema` email checks.
  - **The `validate` middleware** (`src/middleware/validator.js`): it replaces
    `req.body` with parsed data, puts parsed query values in
    `req.validatedQuery`, calls `next()` on success, and returns
    `400 {success:false, message:"Validation failed", errors:[{field, message}]}`
    on a Zod error.
  - **Pure helpers** in `src/lib/util.js`:
    - `getApplicationStats`: counts per status plus `total`.
    - `generateSecureToken`: a 64-hex `plainToken`, and `hashedToken` equals
      the SHA-256 of `plainToken`.
    - `sendSuccess` and `sendError`: the response shape and status code.
    - `generateUniqueUsername`: name sanitization, email fallback, the `user`
      fallback, and the collision suffix, with `prisma.user.findUnique` mocked.
  - **JWT helpers** in `src/lib/jwt.js`: a generate and verify round trip with
    issuer and audience; a token signed with another secret is rejected.
- Document the command:
  - Add `Test: npm test` to the AGENTS.md Commands section and remove the
    "npm test is the npm placeholder" note there.
  - Update the Testing section of `coding-standards.md` to describe the
    configured runner, where tests live, and how to mock Prisma.

## Out of scope

- Any change to product code under `src/`. When a test exposes a bug, record it
  in the spec's evidence and leave it for a `/fix`; do not change the assertion
  to match the bug.
- HTTP and database integration tests, Supertest, and coverage tooling.
- CI, GitHub workflows, and a combined `Verify` command (that is `/ci`).
- ESLint configuration and the broken `npm run build`.
- The TypeScript migration (item 20).
- The duplicate, unused `src/lib/schemas/auth.schema.js`, `job.schema.js` and
  `forum.schema.js` files. Test only `schemas.js` and `profile.schema.js`,
  which the routes actually import.

## Build loop

`workflow.stepReview` is `feature`: build all steps, then present one final
review packet. `workflow.checkpointCommits` is `disabled`, so there are no
per-step checkpoint commits. `/complete` makes the single feature commit.

## Build steps

- [x] **1. Runner and script.** Set `"test": "node --test \"test/**/*.test.js\""`
  in `package.json` and add `test/schemas.test.js` with the validator tests.
  First confirm what `npm test` does when no test file matches, and record the
  exit code. Observed: exit 0 (`# tests 0`). Per the recorded decision, keep
  `node --test` as is; step 4 rewords the standard.
  **Done when:** `npm test` runs the schema tests, they pass, and the summary
  shows a non-zero test count. Breaking one assertion on purpose makes
  `npm test` exit non-zero, and the assertion is then restored.
- [x] **2. Validate middleware tests.** Add `test/validator.test.js`, using
  plain `req`, `res` and `next` stubs. Do not use Express.
  **Done when:** tests prove the success path (`req.body` replaced, `next`
  called once), `req.validatedQuery` is set, and the exact 400 body with
  `message: "Validation failed"` and `errors[].field` appears for an invalid
  body. `npm test` passes.
- [x] **3. Helper tests.** Add `test/util.test.js` and `test/jwt.test.js`.
  Mock `generateUniqueUsername`'s database lookup by assigning a fake to
  `prisma.user.findUnique` and restoring the original after each test
  (`mock.method` was tried and rejected by the Prisma 7 delegate; see the
  recorded decision). Do not refactor `util.js`. For `jwt.js`, set
  `process.env.JWT_SECRET` before a dynamic `import()`, because the module
  reads the secret at load time. Tests must not need MySQL, MongoDB, SMTP or a
  running server.
  **Done when:** all the helper cases listed in In scope pass. `npm test`
  passes with Docker MySQL stopped and the dev server not running.
- [x] **4. Document the command.** Update the `AGENTS.md` Commands section and
  the `coding-standards.md` Testing section.
  **Done when:** `AGENTS.md` lists `Test: npm test` and no longer calls
  `npm test` a placeholder. The Testing section names `node:test`, the
  `test/**/*.test.js` location and the Prisma mocking pattern, and its
  empty-suite line reads: the summary must show a non-zero test count. A final
  `npm test` is green.

## Files / areas

- `package.json`: the `test` script only. No dependency changes.
- `test/schemas.test.js`, `test/validator.test.js`, `test/util.test.js` and
  `test/jwt.test.js` are new.
- `AGENTS.md`: the Commands section.
- `blueprint/context/coding-standards.md`: the Testing section.

## Data / contracts

- No API, database or response-shape changes.
- The test command contract is `npm test`. It exits 0 only when every
  `test/**/*.test.js` test passes, and exits non-zero on any failure.
- Importing `src/lib/util.js` loads `src/lib/prisma.js`, which imports
  `prisma/generated/client.ts`. That needs Node 22.18 or later for type
  stripping; local Node is 22.22 and cPanel is 22.24.0. Constructing the
  Prisma client does not connect to the database, and only a query does, so
  mocking `findUnique` keeps tests offline.
- `prisma.js` imports `dotenv/config`, so a local `.env` is read when present.
  Tests must not depend on any `.env` value; `jwt.test.js` sets its own
  `JWT_SECRET`.

## Testing

This feature is the test setup. Evidence:

- the `npm test` output, with pass counts;
- one deliberately broken assertion showing a non-zero exit;
- the empty-suite exit code;
- a run with the database and server down.

No live API check is needed, because product behaviour does not change.

## Notes for the AI

- Use ES modules, matching `"type": "module"`.
- Import with relative paths such as `../src/lib/util.js`.
- Use `node:assert/strict`.
- Keep tests small and readable: one `describe` per unit, plain fixtures, no
  shared test framework or helpers module unless two files need it.
- Do not read or print `.env`.
- Line endings: the repo uses CRLF on checkout; let Git normalize.
- Independent review is not expected under `when-sensitive`, because no auth,
  data or security behaviour changes. If a step ends up touching `src/`, that
  changes and needs raising.

## Verification evidence

- Empty suite: `npm test` with no test files printed `# tests 0` and exited 0. Per the recorded decision the standard now says the summary must show a non-zero test count.
- Final `npm test`: `# tests 34`, `# pass 31`, `# fail 0`, `# todo 3`, exit 0.
- Deliberate break: changing one expected value in `test/schemas.test.js` gave `# fail 1` and exit 1; restoring it gave exit 0.
- Offline: `npm test` with `MYSQL_HOST=192.0.2.1` (unreachable), bogus DB credentials and an empty `JWT_SECRET` passed, so the suite needs no database, server or `.env`.
- `mock.method(prisma.user, "findUnique", ...)` failed with "The argument methodName must be a method. Received undefined"; direct assignment works (recorded decision).
- **Bug found, not fixed (out of scope):** `generateJwtToken` in `src/lib/jwt.js` throws on every call ("Bad \"options.audience\" option. The payload already has an \"aud\" property."). `src/lib/jwt.js` is not imported anywhere (login and `src/middleware/auth.js` call `jsonwebtoken` directly), so no live route is affected. The three tests that call it are marked `{ todo }` and still run. Next step: `/fix`.
- No file under `src/` changed (`git diff --name-only`).


<!-- blueprint:completion {"schemaVersion":2,"specBytes":8855,"specSha256":"d338aabe6b3bdd36d3e644c06f8b8875811cbfd7bd37eb885870abaeefb4d254","branch":"refs/heads/feature/unit-test-runner","head":"b0e16a7d5355abe750027f08a42c74e3b9993360","baseRef":"refs/heads/main","baseCommit":"b0e16a7d5355abe750027f08a42c74e3b9993360","sourceTree":"3e4856524d28f635d3d1cb7c65794ae42c36ef5e","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

```bash
npm test
```

Expected (the end of the output):

```text
# tests 34
# pass 31
# fail 0
# todo 3
```

This proves: `npm test` runs the new suite and passes; the 3 todo tests are the known `generateJwtToken` bug.
