# Project Plan

> One of the two planning docs you provide. Use as much detail as the project
> needs, including rationale, constraints, examples, edge cases, and explicit
> exclusions that should guide later feature work. Draft it directly, develop it
> through any AI conversation, or optionally run `/discovery` for a guided deep
> planning session. The content is always yours to direct. When it is filled in,
> run `/overview` to generate the project overview from this plus `build-plan.md`.

**Requirements source:** docs/peoplemed.md

> Have a PRD or spec with exact wording? Save it in this repository as a
> Markdown or text file, replace `none` above with its path from the project
> root, such as `docs/PRD.md`, and run `/overview`. Feature specs then copy
> the lines that apply word for word. Leave `none` if you have no such file.

**Earlier plans:** none

> Starting a new version? Copy both plans into a folder such as
> `blueprint/archive/v1/`, trim this plan to what is still true, and replace
> `none` above with that folder's path. Keep completed build-plan items checked
> and keep their numbers. Feature searches the earlier plans for each
> feature's subject and reads only the sections that match.

## 1. Problem - What problem are we solving?

From `docs/peoplemed.md`: Africa has both a shortage of health workers and
unemployed health workers. Employers spend too long finding qualified
candidates; professionals struggle to find relevant opportunities, mentors and
career guidance; opportunities, education and communities are spread across
many channels. The result is slow hiring, underemployment and slower career
growth.

This repository is the **backend API** for PeopleMed: a trusted, two-sided
network linking healthcare professionals and health institutions through
recruitment, mentorship and community. It is an MVP / proof of concept.

## 2. Users - Who is this for?

- **Professionals** (`professional` role): doctors, nurses and midwives,
  pharmacists, laboratory scientists, physiotherapists, radiographers, dentists,
  other allied health professionals, students, NYSC healthcare corps members and
  early-career professionals.
- **Institutions** (`recruiter` role): hospitals, clinics, diagnostic centres,
  universities and training institutions, NGOs, professional bodies, healthcare
  companies and recruiters.
- **Admins** (`admin` role): PeopleMed staff who oversee users, jobs and
  verification.
- **Mentors**: experienced practitioners offering paid mentorship (not yet
  modelled in the code).

Nigeria first; wider African expansion later. Salaries default to NGN.

## 3. Features - What does the MVP need?

Product capabilities from the requirements source:

Now (MVP):

1. **Auto-Recruitment Job Matching** (core value proposition)
2. **Text-Based Community Chat/Forum** (driving platform engagement)
3. **Paid Career Mentorship**

Later:

4. **Credit-based professional courses**
5. **Medical Consultation**
6. **Drug Availability and Accessibility**

Notes on scope:

- Item 2 is the forum for now. Real-time chat may come later, only if it is
  important enough and not too technically or resource demanding.
- "Credit-based" in item 4 means CPD credits from professional bodies.
- Items 5 and 6 serve patients and pharmacies, not only professionals and
  institutions. They bring new users and regulatory constraints (health data
  under the NDPA, telemedicine rules, NAFDAC); scope these before they move
  out of Later.

Already built in this API:

- Registration for professionals and recruiters, login/logout (JWT bearer),
  session lookup, admin-issued access tokens
- Email verification with hashed, expiring tokens and rate-limited resend
- Profiles: current user, public profile by username, recruiter and
  professional profile updates
- Recruiter job lifecycle: create (draft or active), update, publish, close,
  list own jobs, toggle AI matching, view applicants with stats, update
  application status, view matched candidates
- Professional job flows: browse/search active jobs, recommended jobs (rule
  based on profile), job detail, apply
- Forum: list posts, get post with comments, create post (professionals),
  comment
- Admin: list professionals with experience, view a professional's
  experience, list all jobs
- Public job board: searchable external job listings stored in MongoDB
- Health check at `GET /v1/health`

Not built yet: password reset completion, mentorship, an actual matching
engine (the `JobMatch` table exists but nothing computes scores),
notifications, forum edit/delete, admin verification of professionals and
recruiters.

## 4. Data - What are we storing?

MySQL via Prisma (`prisma/schema.prisma`):

- `User` - email, password hash, role, username, email verification and
  password reset tokens (hashed)
- `Professional` - names, contact, location, specialization, years of
  experience, verification status, NYSC certificate URL, licence number
- `ProfessionalExperience` - organization, title, dates, description
- `Recruiter` - names, contact, location, institution name/type, CAC
  registration, verified flag
- `Job` - title, status (draft/active/closed), location, type, arrangement,
  education, experience, skills and certifications (JSON), salary range,
  description, deadline, AI matching flag
- `JobApplication` - one per professional per job, with status
- `JobMatch` - score (0-100) and reasons per professional per job
- `Post`, `Comment` - forum content

MongoDB: `peoplemed.job_board` collection of external job listings, read only
by the public job board endpoint.

## 5. Tech - What stack are we using?

- Node.js, ES modules, plain JavaScript (`.js`); run in dev with `tsx` via
  `nodemon`
- Express 5, `helmet`, `cors`, `morgan`, `cookie-parser`,
  `express-rate-limit`
- Zod 4 for request validation via `src/middleware/validator.js`
- Prisma 7 with the client generated into `prisma/generated`
- **Database:** MySQL is primary (MariaDB driver adapter, Docker Compose for
  local). PostgreSQL support (`pg`, `@prisma/adapter-pg`) is kept on purpose:
  the project switches between them based on available funds and
  infrastructure.
- MongoDB (official driver) for the external job board; keep it.
- JWT (`jsonwebtoken`) auth, `bcryptjs` password hashing
- **Email:** Nodemailer over SMTP is primary. SendGrid and AWS SES code is kept
  as an alternative in case of a provider switch.
- **Planned:** migrate the codebase from JavaScript to TypeScript.

## 6. Monetize - How will this make money?

From `docs/peoplemed.md`. Near term: commissions on paid mentorship sessions,
premium recruitment services for healthcare organisations, and subscription
plans for advanced recruitment and career tools. Future: sponsored job
postings, institutional partnerships, certification and upskilling
partnerships, and healthcare workforce analytics.

> TODO (confirm): no payment provider is chosen or integrated yet. Paid
> mentorship will need one.

## 7. UI/UX - How should this look and feel?

Not applicable to this repository; it is an API consumed by a separate
frontend client (`CLIENT_BASE_URL` in the environment). Responses are JSON,
mostly shaped `{ success, message, data, error }`.

## 8. Deployment - Where and how will this ship?

Target host: **cPanel**, as a Node.js application (the frontend is also on
cPanel, using a custom `server.js` to run Next.js).

Known facts:

- App type: Node.js HTTP API, start command `npm start` (`node src/index.js`)
- cPanel has no Docker: `docker-compose.yml` is local development only. Use
  cPanel's MySQL databases in production.
- MongoDB is not provided by cPanel; `MONGODB_URI` must point to an external
  host.
- Node.js version: **22.24.0** in cPanel. `src/lib/prisma.js` imports the
  generated client as a `.ts` file, which plain `node` handles only from
  22.18+ (or 23.6+), so don't select an older version.
- Domain: **api.peoplemed.ng** (API base URL `https://api.peoplemed.ng/v1`).
- Deploys: sometimes `git pull` inside cPanel, sometimes direct file/folder
  upload. Either way, install dependencies and run
  `npm run db:migrate:deploy` on the server before restarting the app.
  `prisma/generated` is committed, so a pull or upload includes it.
- Port from `PORT`, default 5000; routes mounted under `/v1`
- Health check: `GET /v1/health`
- Migrations in production: `npm run db:migrate:deploy`
- Env vars by name: `PORT`, `NODE_ENV`, `JWT_SECRET`, `MYSQL_HOST`,
  `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`, `MYSQL_PORT`,
  `DATABASE_URL`, `SHADOW_DATABASE_URL`, `MONGODB_URI`, `SMTP_HOST`,
  `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL`, `CLIENT_BASE_URL`
- Storage: MySQL (or PostgreSQL) plus MongoDB

## 9. Usage model and constraints (optional)

- Internet-facing API for the public; users self-register.
- Handles personal and professional data (licence numbers, NYSC
  certificates, contact details), so auth, ownership checks and secret
  handling are real trust boundaries.
- MVP / proof of concept: build for current scale, keep infrastructure
  switchable and cheap.
