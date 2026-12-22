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
