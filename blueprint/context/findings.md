# Findings

> **Generated file.** The findings ledger: review findings raised by `/audit`
> against the work in progress, each with a durable ID, severity (P0-P3), and
> status. `/implement` marks repaired findings `fixed`, a later `/audit` pass
> moves them to `closed`, and `/complete` refuses to land while any P0 or P1
> finding is `open` or `fixed`, then archives resolved findings with the work
> and resets this file.

### F-01 [P2] open - Profile lookup by username returns any user's email to every authenticated caller

**File:** src/api/profile/profile.controller.js:122
**Found:** 2026-12-22 by /audit (scope: current; lens: security; independent review)
**Why it matters:** Before this change `GET /v1/profile/:username` always
returned 403, so the payload was unreachable. Step 2 makes it work for any
professional, recruiter or admin, and the response includes `email`. Users
self-register (project overview, Usage model), and usernames come from
`firstName_lastName` (`src/lib/util.js:14`), so they are easy to guess. Any
self-registered account can therefore look up other members' email addresses,
and the overview lists contact details as a trust boundary. The spec and
`docs/api.md` describe the response as "the same fields as `/me` plus
`username`", so the field set matches the approved contract. That is why this is
recorded as P2 and needs a product decision rather than a silent repair.
**Suggested fix:** Decide whether another member's email belongs in a profile
lookup. If not, drop `email` from the `getPublicProfile` response unless the
caller is the profile owner or an admin, and update `docs/api.md` (plus the
frontend copy). Requirement lost: a frontend that shows another user's email on
their profile page. This changes shipped contract behaviour, so it needs the
user's explicit decision first.
**Resolution:**

### F-02 [P3] open - Auth controller still carries unused imports after its import block was edited

**File:** src/api/auth/auth.controller.js:12
**Found:** 2026-12-22 by /audit (scope: current; lens: quality; independent review)
**Why it matters:** This change edits the controller's import block and removes
the unused `verifyUrl` variable, but `verifyEmailHtml` (line 12) and `date` from
`zod` (line 15) are still imported and never used. Coding standards (Code
Quality) say to clean up unused imports when editing a file. No runtime effect.
**Suggested fix:** Delete both import lines. Requirement lost: None.
**Resolution:**

### F-03 [P3] open - New reset handlers query Prisma from the controller instead of the auth DAO

**File:** src/api/auth/auth.controller.js:317
**Found:** 2026-12-22 by /audit (scope: current; lens: quality; independent review)
**Why it matters:** Coding standards (File Organization, Code Quality) say new
code puts database access in a DAO; `requestPasswordReset` (lines 317, 322) and
`confirmPasswordReset` (line 366) call `prisma.user` directly, although
`auth.dao.js` already exposes `getUserByEmail`. The spec's wording ("in one
`prisma.user.updateMany`") and the neighbouring verify/resend handlers follow the
same direct pattern, so this is drift rather than a defect.
**Suggested fix:** Use `authDao.getUserByEmail` for the lookup and add small DAO
functions for storing the reset token and for the conditional `updateMany`,
keeping the token and expiry in its `where`. Requirement lost: None. Optional;
the user may accept it as matching the file's existing pattern.
**Resolution:**
