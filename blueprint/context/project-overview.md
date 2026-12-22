# PeopleMed Backend - Project Overview

<!-- blueprint:source-hash 41de95350f146a27768f21de93390738e50f49f10ffedcb839eb58f946f40489 -->

> The backend API for PeopleMed, a trusted two-sided network linking healthcare
> professionals and health institutions through job matching, a professional
> forum and paid career mentorship. Nigeria first; MVP / proof of concept.

**Requirements source:** docs/peoplemed.md

## Problem

Africa has both a shortage of health workers and unemployed health workers.
Employers take too long to find qualified candidates, and professionals
struggle to find relevant jobs, mentors and career guidance because these are
spread across many channels. PeopleMed puts them in one trusted place.

## Users

| Role | Who | Needs |
|---|---|---|
| `professional` | Doctors, nurses, pharmacists, lab scientists, allied health, students, NYSC corps members, early-career | Find and apply to jobs, recommendations, forum, mentorship |
| `recruiter` | Hospitals, clinics, diagnostic centres, universities, NGOs, healthcare companies | Post jobs, track applicants, see matched candidates |
| `admin` | PeopleMed staff | Oversee users and jobs, verify credentials |
| Mentor | Experienced practitioners | Offer paid mentorship (not yet modelled) |
| Anonymous | Anyone | Public job board, health check |

## Usage model

- Internet-facing API; users self-register.
- Holds personal and professional data (licence numbers, NYSC certificates,
  contact details): auth, ownership checks and secret handling are real trust
  boundaries.
- MVP / proof of concept: build for current scale; keep infrastructure
  switchable (MySQL or PostgreSQL, SMTP or another mail provider) and cheap.

## Features

Product capabilities: **Now** - (1) Auto-Recruitment Job Matching, the core
value proposition, (2) Text-Based Community Chat/Forum, (3) Paid Career
Mentorship. **Later** - (4) CPD-credit courses, (5) Medical Consultation,
(6) Drug Availability and Accessibility.

Shipped:

1. **Project foundation** - Express 5 app under `/v1`, security middleware, Zod validation, error handler, rate limiters, health check.
2. **Database schema on MySQL** - Prisma models and migrations for all current data.
3. **Registration and login** - professional and recruiter sign-up, JWT login/logout, session, admin-issued tokens.
4. **Email verification** - hashed expiring tokens, verify and rate-limited resend over SMTP.
5. **Profiles** - current user, public profile by username, role-specific updates.
6. **Recruiter job management** - create, update, publish, close, list own, AI matching toggle.
7. **Applicant tracking** - applicants with status stats, status updates, matched candidates view.
8. **Professional job flows** - browse/search, rule-based recommendations, detail, apply.
9. **Community forum** - posts, comments (capability 2; chat deferred).
10. **Admin listings** - professionals with experience, jobs.
11. **Public job board** - searchable external listings from MongoDB.

Roadmap:

12. **Security hardening**, split in two:
    - 12a. **Access control and validation** - next up; admin route auth, required `JWT_SECRET`, `authorize` and profile lookup fixes, validated registration and profile bodies, no self-set verification, no leaked errors.
    - 12b. **Consistent response shape** - `{ success, message, data, error }` everywhere; coordinated with the frontend.
13. **Password reset** - request and confirm using existing token fields.
14. **Unit test runner** - runner plus first tests for validators and helpers.
15. **Forum edit and delete** - authors manage their own posts and comments.
16. **Admin verification** - verify licences, NYSC status and recruiter institutions; trust layer for 17 and 18.
17. **Paid career mentorship** - capability 3; mentors, requests, sessions.
18. **Auto-recruitment job matching** - capability 1; compute `JobMatch` scores.
19. **Notification dispatcher** - in-app and email notifications.
20. **TypeScript migration** - JS to TS.
21. **README refresh** - document the real stack, structure and routes.

Later:

22. **Credit-based professional courses** - capability 4; CPD credits from professional bodies.
23. **Medical Consultation** - capability 5; patient-facing, needs scoping first.
24. **Drug Availability and Accessibility** - capability 6; patient and pharmacy facing, needs scoping first.

## Data model

MySQL via Prisma (`prisma/schema.prisma`). All ids are UUID strings. Models
with `createdAt`/`updatedAt` noted as "timestamps".

### Enums

- `Role`: professional, recruiter, admin
- `VerificationStatus`: unverified, pending, verified
- `JobStatus`: draft, active, closed
- `WorkArrangement`: on_site, hybrid, remote
- `EducationRequirement`: diploma, hnd, bachelors, masters, doctorate, other
- `JobType`: full_time, part_time, locum, contract
- `SalaryPeriod`: hourly, daily, monthly, yearly
- `ApplicationStatus`: submitted, reviewing, shortlisted, rejected, hired, withdrawn

### User

- `email` (unique), `username` (unique, optional, generated from name), `password` (bcrypt hash), `role` (Role, default professional)
- `isEmailVerified`, `emailVerificationToken` (SHA-256 hash), `emailVerificationExpires`, `lastEmailSentAt`, `verifiedAt`
- `passwordResetToken` (SHA-256 hash), `passwordResetExpires` - used by item 13
- timestamps
- has one `Professional` or one `Recruiter`; has many `Post`, `Comment`

### Professional

- `userId` (unique, cascade delete), `firstName`, `lastName`, `phoneNumber?`, `country?`, `city?`
- `specialization?`, `yearsOfExperience` (int, default 0)
- `verificationStatus` (VerificationStatus), `nyscCertUrl?`, `licenceNumber?` - reviewed by item 16
- has many `ProfessionalExperience`, `JobApplication`, `JobMatch`
- indexes: specialization, country, city

### ProfessionalExperience

- `professionalId`, `organization`, `jobTitle`, `startDate`, `endDate?`, `description?`, timestamps

### Recruiter

- `userId` (unique, cascade delete), `firstName`, `lastName`, `phoneNumber?`, `country?`, `city?`
- `institutionName`, `institutionType`, `cacReg?`, `isVerified` (bool) - reviewed by item 16
- has many `Job`

### Job

- `recruiterId`, `jobTitle`, `status` (JobStatus, default draft), `country?`, `city?`
- `jobType`, `workArrangement`, `educationRequirements`, `requiredExperience` (int)
- `requiredSkills` (JSON), `certifications` (JSON)
- `salaryMin?`, `salaryMax?` (decimal), `salaryCurrency` (default NGN), `salaryPeriod?`
- `jobDescription`, `responsibility`, `applicationDeadline?`
- `aiMatchingEnabled` (bool), `publishedAt?`, `closedAt?`, timestamps
- has many `JobApplication`, `JobMatch`

### JobApplication

- `jobId`, `professionalId`, `status` (ApplicationStatus, default submitted), timestamps
- unique (jobId, professionalId)

### JobMatch

- `jobId`, `professionalId`, `score` (float 0-100), `reasons?` (JSON breakdown), timestamps
- unique (jobId, professionalId); index (jobId, score)

> Lock: item 18 fills this table; recruiters already read it through
> `GET /v1/jobs/:jobId/matches`. Keep the shape.

### Post / Comment

- `Post`: `title`, `content`, `authorId` -> User, timestamps; has many `Comment`
- `Comment`: `content`, `postId`, `authorId` -> User, `createdAt`

### MongoDB `peoplemed.job_board`

External job listings (`job_id`, `job_title`, `employer_name`, location,
employment type, remote flag, salary range, apply link, posted date). Read
only, by the public job board.

> Not yet modelled: mentors, mentorship sessions, notifications, courses.
> Their features (17, 19, 22) define the new models.

## Tech stack

- **Node.js, JavaScript ES modules** - runtime; `tsx` + `nodemon` in dev; TypeScript migration planned (item 20)
- **Express 5** - HTTP API with `helmet`, `cors`, `morgan`, `cookie-parser`, `express-rate-limit`
- **Zod 4** - request validation middleware
- **Prisma 7** - ORM, client generated to `prisma/generated`
- **MySQL** - primary database (MariaDB adapter, Docker for local); **PostgreSQL** kept as a switchable alternative
- **MongoDB** - external job board only
- **jsonwebtoken, bcryptjs** - bearer-token auth, password hashing
- **Nodemailer (SMTP)** - primary email; SendGrid/SES kept as alternatives

## Monetization

Not in the code yet. Planned: commissions on paid mentorship, premium
recruitment services for institutions, subscription plans for advanced
recruitment and career tools. Later: sponsored postings, partnerships,
certification partnerships, workforce analytics.

## API surface

JSON API consumed by a separate frontend (`CLIENT_BASE_URL`). Responses use
`{ success, message, data, error }`. All routes under `/v1`:

- `/health` - server and database health
- `/auth` - register (professional, recruiter), login, logout, session, generate-token, verify-email, resend-verification
- `/profile` - me, by username, update recruiter, update professional
- `/jobs` - recruiter CRUD and lifecycle, applicants, matches, application status; professional browse, recommended, detail, apply
- `/forum` - posts, post detail, create post, comment
- `/admin` - professionals, professional experience, jobs
- `/public` - job board

## Deployment

Host: **cPanel** Node.js application, Node **22.24.0**, at **api.peoplemed.ng** (base URL `https://api.peoplemed.ng/v1`). The frontend is on cPanel too.

- Start: `npm start` (`node src/index.js`); port `PORT`, default 5000
- Migrations: `npm run db:migrate:deploy` before start
- Health check: `GET /v1/health`
- Env vars: `PORT`, `NODE_ENV`, `JWT_SECRET`, `MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`, `MYSQL_PORT`, `DATABASE_URL`, `SHADOW_DATABASE_URL`, `MONGODB_URI`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL`, `CLIENT_BASE_URL`
- Storage: cPanel MySQL in production (Docker Compose is local only); MongoDB on an external host via `MONGODB_URI`
- Runtime: plain `node` must support `.ts` imports (Node 22.18+ or 23.6+) because `src/lib/prisma.js` imports the generated client as `.ts`; do not select an older cPanel Node version
- Deploy: `git pull` inside cPanel or direct file/folder upload; then install dependencies and run `npm run db:migrate:deploy` before restarting. `prisma/generated` is committed.

## Open questions

> Resolve in the plans, then re-run /overview.

- **Payments for mentorship:** the source calls sessions "paid", but item 17
  defers payments and no build-plan item adds a payment provider.
- **Institution revenue features:** premium recruitment and subscriptions are
  near-term revenue in the source, but no build-plan item delivers them.
- **Students and mentors as users:** the source targets students and NYSC
  members and mentorship verifies "student enrolment"; `Role` has no student
  or mentor value yet. Item 17 or 16 should decide.
- **Career preferences for matching:** item 18 scores on "preferences", but
  `Professional` stores no skills or career preferences.
