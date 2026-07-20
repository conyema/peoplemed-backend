# peoplemed-backend

Backend API for PeopleMed services.

## Local Docker development database

Start the local PostgreSQL database using Docker Compose:

```bash
npm run docker:dev-db
```

This brings up a local PostgreSQL container with the following default connection settings:

- Host: `localhost`
- Port: `5432`
- Database: `pmed_dev_db`
- User: `admin`
- Password: `password123`

> If your `.env` file uses `DATABASE_URL`, set it to:
>
> ```bash
> DATABASE_URL="postgresql://admin:password123@localhost:5432/pmed_dev_db"
> ```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file in the project root with at least:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://admin:password123@localhost:5432/pmed_dev_db"
```

## Run locally

Start the backend server in development mode:

```bash
npm run dev
```

Then open `http://localhost:5000` to verify the server is running.

## Start production server

```bash
npm start
```

## Prisma

This project uses Prisma and reads the database connection from `DATABASE_URL`. If you make schema changes, run:

```bash
npx prisma migrate dev
npx prisma generate
```

## Notes

- The Docker Compose service is defined in `docker-compose.yml`.
- The `docker:dev-db` script is configured in `package.json`.
- The backend server entrypoint is `server.js`.
