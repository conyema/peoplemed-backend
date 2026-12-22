# Coding Standards

> Conventions for the PeopleMed backend, written from what the code does today.
> Where the code is inconsistent, the rule below names the pattern new code
> should follow.

## Language and Modules

- Plain JavaScript with ES modules (`"type": "module"`); use `import`/`export`
  and include the `.js` extension in relative imports.
- Code runs through `tsx` in development, so `.ts` files can be imported, but
  new code stays `.js` until the TypeScript migration (build plan item 20)
  lands.
- Load env with `import "dotenv/config"` at entry points; read config from
  `process.env`. Never hardcode secrets or ship insecure fallbacks for them.

## File Organization

- One folder per domain under `src/api/<domain>/`:
  - `<domain>.route.js` - Express `Router`, middleware chain, no logic
  - `<domain>.controller.js` - request/response handling
  - `<domain>.dao.js` - Prisma (or Mongo) queries
- Mount new routers in `src/api/index.js` (served under `/v1`).
- Zod request schemas: `src/lib/schemas/<domain>.schema.js` (the older shared
  file is `src/lib/schemas/schemas.js`).
- Middleware: `src/middleware/` (`auth.js`, `validator.js`, `rateLimiter.js`,
  `errorHandler.js`).
- Shared helpers: `src/lib/` (`prisma.js` client singleton, `util.js`,
  `mailer.js`, `emailTemplates.js`, `jwt.js`).
- Put database access in a DAO for new code. The `job` domain still queries
  Prisma directly from its controller; don't copy that pattern.

## Naming

- Files: `<domain>.<layer>.js`, lowercase.
- Functions and variables: camelCase; controllers named for the action
  (`createJob`, `getJobApplicants`); DAO functions named for the query
  (`selectAllPosts`, `createPost`).
- Constants: SCREAMING_SNAKE_CASE.
- Prisma models PascalCase, fields camelCase, enum values snake_case
  (`full_time`, `on_site`).
- Debug namespaces: `app:<domain>`.

## Routes and Middleware

- Order the chain: rate limiter, `authJWT`, `authorize(...roles)`,
  `validate(schema)`, controller.
- `authorize` takes roles as separate arguments: `authorize("recruiter",
  "admin")`, not an array.
- Use `authLimiter` for auth and public endpoints, `writeLimiter` for writes.
- Every non-public route needs `authJWT` plus `authorize` with the allowed
  roles. Admin routes are admin-only.
- `docs/api.md` is the contract with the frontend. Any change to a route,
  request body, response shape or status code updates it in the same change,
  and the updated copy goes to `peoplemed-frontend/docs/api.md`.

## Validation

- Validate every request body, params and query with Zod through
  `validate({ body, params, query })`.
- Validated query values are on `req.validatedQuery`, not `req.query`.
- Validate IDs as UUIDs.

## Authorization and Ownership

- Identity comes only from the verified JWT (`req.user.id`, `req.user.role`,
  `req.user.profileId`). Never trust a user, recruiter or professional ID from
  the body.
- Before changing a record, check that the caller owns it (for example a job's
  `recruiterId` matches the caller's recruiter profile) and return 404 or 403
  if not.
- Store secrets and tokens hashed (SHA-256 for one-time tokens via
  `generateSecureToken`, bcrypt for passwords). Never return password or token
  fields in responses.
- Auth flows that take an email must not reveal whether an account exists.

## Responses and Error Handling

- Response shape: `{ success, message, data, error }`. Use `sendSuccess` and
  `sendError` from `src/lib/apiResponse.js` in new code; older controllers
  build the object inline.
- Wrap controller bodies in `try/catch`; log with `debug(error)`, then return a
  generic message with the right status. Never send `error.message` or stack
  traces to the client.
- Status codes: 200/201 success, 400 validation, 401 unauthenticated, 403
  forbidden, 404 not found, 409 conflict, 429 rate limited, 500 unexpected.

## Database

- Prisma for all relational access through `src/lib/prisma.js`. The client is
  generated into `prisma/generated` (`npm run db:generate`).
- MySQL is primary. Keep schema and queries portable to PostgreSQL: no
  MySQL-only raw SQL without a reason, and keep the Postgres adapter
  available.
- Schema changes go through `npm run db:migrate` (named migrations), not
  `db:push`. Production uses `npm run db:migrate:deploy`.
- MongoDB is only for the external job board (`src/lib/config/mongo.js`).

## Email

- Nodemailer over SMTP (`src/lib/mailer.js`) is the primary transport. The
  SendGrid and SES services are alternatives; don't wire them in unless the
  provider changes.
- HTML templates live in `src/lib/emailTemplates.js`.

## Testing

The runner is Node's built-in `node:test` with `node:assert/strict`, run by
`npm test` (`node --test "test/**/*.test.js"`). It adds no dependency and works
on Node 22. Tests live in `test/` as `<unit>.test.js`, one `describe` per unit,
importing source by relative path (`../src/lib/util.js`). The suite needs no
database, server or `.env` value; set any env a module reads at load time (for
example `JWT_SECRET`) before a dynamic `import()`.

**The opt-in switch is one signal: a `test` command in the Commands section of
`AGENTS.md`.** Declare one and **tests become a gate for logic-bearing steps**,
not an optional extra; leave it out and the loop verifies logic with the evidence
it already uses (running the server and calling the endpoint, API output). Adding
the runner is itself a deliberate step, never a silent mid-step install. This is
the single definition of the switch; the skills and `ai-interaction.md` only
point back here.

When `AGENTS.md` declares a `Verify` command, treat it as the umbrella automated
gate. It combines only the checks this project actually has. `/ci` owns Verify
and CI setup.

- **What to test, once a runner exists:** pure logic where a wrong answer is
  possible: Zod schemas, `generateUniqueUsername`, `getApplicationStats`,
  token helpers, matching and scoring logic.
- **What not to test:** full HTTP and database integration. Verify those by
  calling the running API.
- **The gate (when a runner is configured):** a build step that adds in-scope
  logic must ship a passing test in the same reviewable diff, and the test
  command must be green before the step is approved, before any checkpoint
  commit, and before `/complete` merges.
- `node --test` exits 0 when no file matches, so the summary must show a
  non-zero test count.
- Mock Prisma and external services (SMTP, MongoDB) in unit tests. Prisma 7
  model delegates reject `mock.method`, so assign a fake directly and restore
  the original after each test:

  ```js
  const original = prisma.user.findUnique;
  afterEach(() => { prisma.user.findUnique = original; });
  prisma.user.findUnique = mock.fn(async () => null);
  ```

- A test that exposes a bug stays in the suite marked
  `{ todo: "<bug>" }` until a `/fix` lands. Never change the assertion to
  match the bug.

HTTP and database behaviour is still verified by running `npm run dev` and
calling the affected endpoints (curl or an HTTP client), recording the request
and response as evidence.

## Code Quality

- No new commented-out code; remove dead code you touch instead of
  commenting it out.
- No unused imports or variables (several files import unused helpers, such as
  `success` from `zod`; clean them up when editing those files).
- Keep functions under 50 lines when possible; move query building into the
  DAO.

## Comments

Write code that explains itself; comment only what the code cannot say.
Over-commenting is a common AI tell, so resist it.

- Comment the **why**, not the **what**. Delete any comment that restates the code.
- No banner/header blocks, section dividers, or step-by-step narration of obvious
  code. A file does not need a comment announcing each region.
- A comment earns its place only when it captures something the code can't: a
  non-obvious decision, a gotcha or workaround, why a value is what it is, or a
  link to a spec or issue.
- Prefer self-documenting names and small functions over explanatory comments.
- Keep doc comments minimal: a one-line purpose on an exported type or function is
  plenty; don't write JSDoc that just repeats the signature.
- When in doubt, leave the comment out.

## Writing

- No em dashes (U+2014) in generated content: docs, comments, commit messages,
  READMEs, specs. They read as AI-generated.
- Use a hyphen for `term - description` separators; rephrase prose with commas,
  parentheses, or a colon. Avoid en dashes and the ellipsis character too.
