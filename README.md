# peoplemed-backend

A backend API for PeopleMed built with **Node.js**, **Express.js**, **PostgreSQL** (via Docker), and **Prisma ORM**. TypeScript is configured for future migration; all API source files are currently plain JavaScript.

---

## Tech Stack

| Layer     | Technology                           |
| --------- | ------------------------------------ |
| Runtime   | Node.js                              |
| Framework | Express.js                           |
| Database  | PostgreSQL 17-alpine (Docker)        |
| ORM       | Prisma                               |
| Language  | JavaScript (TypeScript config ready) |

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [Docker](https://www.docker.com/) & Docker Compose
- npm

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Conyema/peoplemed-backend.git
cd peoplemed-backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

```bash
cp .env.example .env
```

Edit `.env` with your preferred values (the defaults work out of the box with Docker Compose).

### 4. Start the PostgreSQL database

```bash
docker compose up -d
```

### 5. Generate the Prisma client

```bash
npm run db:generate
```

### 6. Run database migrations

```bash
npm run db:migrate
```

### 7. Start the development server

```bash
npm run dev
```

The API will be available at **http://localhost:5000**.

---

## Available Scripts

| Script                      | Description                                  |
| --------------------------- | -------------------------------------------- |
| `npm start`                 | Start the server (production)                |
| `npm run dev`               | Start with nodemon (auto-restart on change)  |
| `npm run build`             | Compile TypeScript to `dist/`                |
| `npm run db:generate`       | Generate the Prisma client                   |
| `npm run db:migrate`        | Create and apply a new migration (dev)       |
| `npm run db:migrate:deploy` | Apply pending migrations (production)        |
| `npm run db:push`           | Push schema changes without a migration file |
| `npm run db:studio`         | Open Prisma Studio (database GUI)            |

---

## API Endpoints

| Method | Path      | Description                    |
| ------ | --------- | ------------------------------ |
| GET    | `/health` | Server & database health check |

---

## Project Structure

```
peoplemed-backend/
├── prisma/
│   ├── schema.prisma       # Prisma data models
│   └── migrations/         # Database migration history
├── src/
│   ├── index.js            # Server entry point
│   ├── app.js              # Express app setup
│   ├── lib/
│   │   └── prisma.js       # Prisma client singleton
│   └── routes/
│       └── health.js       # Health-check route
├── docker-compose.yml      # PostgreSQL 17-alpine container
├── prisma.config.ts        # Prisma configuration
├── tsconfig.json           # TypeScript configuration
└── .env.example            # Environment variable template
```
