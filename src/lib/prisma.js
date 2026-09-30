import "dotenv/config";
// import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../../prisma/generated/client.ts";

/*
const adapter = new PrismaPg({
    connectionString: process.env.MYSQL_URL,
}); */

const adapter = new PrismaMariaDb({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    connectionLimit: 5,
});

const prisma = new PrismaClient({ adapter });

export default prisma;
