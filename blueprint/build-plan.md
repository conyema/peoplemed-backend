# Build Plan

List the features that make up your project, high level and in rough build order.
Keep each item to one line; the details come later in `/feature`.

Plain bullets are fine. When both planning docs are ready, run `/overview`.
It adds tracking numbers and checkboxes to your feature list before generating
the project overview.

Run `/feature` to spec the next unchecked item, or `/feature 2` to pick one.
Keep completed items checked and append new features as the project grows.
Do not renumber completed features; their archived specs refer to those IDs.

Scaffolding the app and prototyping its look are pre-build steps, not features.
Start with your first real slice of functionality.

## Your features

Shipped (adopted from the existing code):

- [x] 1. **Project foundation** - Express 5 app, `/v1` router, helmet/cors/logging, Zod validation middleware, error handler, rate limiters, health check
- [x] 2. **Database schema on MySQL** - Prisma models for users, professionals, recruiters, jobs, applications, matches and forum, with migrations
- [x] 3. **Registration and login** - professional and recruiter sign-up, login/logout with JWT, session lookup, admin-issued access tokens
- [x] 4. **Email verification** - hashed expiring tokens, verify endpoint, rate-limited resend over SMTP
- [x] 5. **Profiles** - current user, public profile by username, recruiter and professional profile updates
- [x] 6. **Recruiter job management** - create, update, publish, close, list own jobs, AI matching toggle
- [x] 7. **Applicant tracking** - applicants per job with status stats, update application status, matched candidates view
- [x] 8. **Professional job flows** - browse/search active jobs, rule-based recommendations, job detail, apply
- [x] 9. **Community forum** - list posts, post with comments, create post, comment
- [x] 10. **Admin listings** - all professionals with experience, a professional's experience, all jobs
- [x] 11. **Public job board** - searchable external job listings from MongoDB

Roadmap:

- [ ] 12. **Security hardening** - require auth on admin `/professionals`, fail fast without `JWT_SECRET`, fix `authorize([...])` array calls that always 403 (e.g. `GET /profile/:username`), consistent `{ success, message, data, error }` responses, no internal error messages leaked to clients
  - [x] 12a. **Access control and validation** - admin route auth, required `JWT_SECRET`, fix array `authorize` calls and the profile lookup, validate registration and profile update bodies, block self-set verification fields, stop leaking internal error messages
  - [ ] 12b. **Consistent response shape** - every endpoint returns `{ success, message, data, error }`; a contract change coordinated with the frontend
- [x] 13. **Password reset** - request and confirm endpoints using the existing hashed reset token fields
- [x] 14. **Unit test runner** - add a runner and first tests for validators and pure helpers
- [ ] 15. **Forum edit and delete** - authors edit and delete their own posts and comments
- [ ] 16. **Admin verification** - admins review and verify professional credentials (licence, NYSC) and recruiter institutions (CAC)
- [ ] 17. **Paid career mentorship** - mentor profiles, mentorship requests and scheduled sessions (CRUD); payments come later
- [ ] 18. **Auto-recruitment job matching** - compute `JobMatch` scores from qualifications, experience, specialty, location and preferences
- [ ] 19. **Notification dispatcher** - in-app and email notifications for key events
- [ ] 20. **TypeScript migration** - convert the codebase from JavaScript to TypeScript
- [ ] 21. **README refresh** - document MySQL as primary, the real project structure and API routes

Later:

- [ ] 22. **Credit-based professional courses** - courses that earn CPD credits from professional bodies
- [ ] 23. **Medical Consultation** - consultations delivered through the platform's professionals
- [ ] 24. **Drug Availability and Accessibility** - finding and accessing medicines
