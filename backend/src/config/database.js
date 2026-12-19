import pg from "pg";
import { env } from "./env.js";

const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL?.trim();

const poolConfig = {
    ...(databaseUrl
        ? {
            connectionString: databaseUrl,
        }
        : {
            host: env.DB_HOST,
            port: env.DB_PORT,
            database: env.DB_NAME,
            user: env.DB_USER,
            password: env.DB_PASSWORD,
        }),
    max: env.DB_POOL_MAX,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
};

export const pool = new Pool(poolConfig);

pool.on("error", (error) => {
    console.error("Unexpected PostgreSQL pool error:", error.message);
});