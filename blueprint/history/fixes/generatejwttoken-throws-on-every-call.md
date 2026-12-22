# Fix: generateJwtToken throws on every call

**Type:** Fix
**Status:** verified
**Branch:** fix/generatejwttoken-throws-on-every-call

## The problem

`generateJwtToken` in `src/lib/jwt.js` builds a payload that already holds
`iss`, `aud` and `jti`, then passes `issuer`, `audience` and `jwtid` as
`jwt.sign` options too. `jsonwebtoken` refuses to sign when a claim is set both
ways and throws `Bad "options.audience" option. The payload already has an
"aud" property.` on every call. Found by feature 14's unit tests.
`test/jwt.test.js` marks the three affected tests `{ todo: KNOWN_BUG }`.

Impact today: none in production. `src/lib/jwt.js` is not imported anywhere.
Login and the generate-token handler call `jwt.sign` directly in
`src/api/auth/auth.controller.js`, and `src/middleware/auth.js` calls
`jwt.verify` directly. The helper must work before anything adopts it.

No requirements-source line or recorded decision covers this helper.

## The fix

In `generateJwtToken`, set each standard claim exactly once:

- Keep `sub`, `role`, any custom claims and the defaulted `jti` value in the
  payload. `iat` is set by `jsonwebtoken`.
- Stop writing `iss`, `aud` and `jti` into the payload. Pass them only through
  the options: `issuer`, `audience`, `jwtid`, plus `expiresIn` (default `"1h"`).
- A caller-supplied `payload` still must not be able to override `iss`, `aud`
  or `jti` into a conflict. Strip those three keys from the spread payload so
  the options win.

Must not change:

- `verifyJwtToken`'s signature or its issuer and audience checks.
- The claim values a token carries: `sub` defaults to `payload.sub`, then
  `payload.id`, then a random 32-hex string. `jti` defaults to `payload.jti` or
  a random 32-hex string. `iss` is `peoplemed`, `aud` is `peoplemed-api`,
  `role` is `payload.role`, and the default expiry is 1 hour.
- Any other file under `src/`. The controller and middleware do not adopt the
  helper here; that would be a separate change.

No new dependency or abstraction.

## Build steps

- [x] **1. Repair `generateJwtToken` and un-todo its tests.** Edit
  `src/lib/jwt.js` as above. In `test/jwt.test.js`, remove the `KNOWN_BUG`
  constant, its comment and the three `{ todo: KNOWN_BUG }` markers. Leave the
  assertions unchanged. Add one test that a payload with its own
  `aud: "evil"` still produces a token whose `aud` is `peoplemed-api`.
  **Done when:** `npm test` reports `# fail 0` and `# todo 0`, with the three
  former todo tests passing. The new override test passes, and
  `git diff --name-only` shows only `src/lib/jwt.js` and `test/jwt.test.js`
  outside `blueprint/`.

## Verify

- `npm test`: every test passes and the summary shows `# todo 0`.
- No live API check is needed. No route calls the helper, so HTTP behaviour
  cannot change. Login and session keep using their own `jwt.sign` and
  `jwt.verify` calls.

## Verification evidence

- `npm test`: `# tests 35`, `# pass 35`, `# fail 0`, `# todo 0`, exit 0. The three former todo tests (round trip, custom expiry, expired token) now pass with unchanged assertions.
- New test "ignores iss, aud and jti claims in the caller payload": a payload with `iss: "evil"`, `aud: "evil"`, `jti: "fixed-id"` yields `iss` `peoplemed`, `aud` `peoplemed-api` and `jti` `fixed-id` (a caller `jti` is still honoured, as before).
- `git diff --name-only` outside `blueprint/`: `src/lib/jwt.js`, `test/jwt.test.js`.
- Independent review not run: `src/lib/jwt.js` is imported nowhere, so no reachable auth boundary changed.


<!-- blueprint:completion {"schemaVersion":2,"specBytes":3521,"specSha256":"c4e182f9e1b14a66ef4ff3d98971b368eab74cfda02586d03a7ca8ebbbbddcfc","branch":"refs/heads/fix/generatejwttoken-throws-on-every-call","head":"a4156defb738feca602ca0ec88a4c0ac45af27c9","baseRef":"refs/heads/main","baseCommit":"a4156defb738feca602ca0ec88a4c0ac45af27c9","sourceTree":"b7d8a028ea8811c1bb301c2a1138fdf9a1033198","landing":"local-merge","absentOptional":[]} -->

## Try it now

Run or do:

```bash
npm test
```

Expected (the end of the output):

```text
# tests 35
# pass 35
# fail 0
# todo 0
```

This proves: the JWT helper now signs tokens; its round-trip, expiry and expired-token tests pass instead of being marked todo.
