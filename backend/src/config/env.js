import dotenv from "dotenv";

dotenv.config();

const port = Number(process.env.PORT || 6169);
const dbPort = Number(process.env.DB_PORT || 5432);
const dbPoolMax = Number(process.env.DB_POOL_MAX || 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be a valid port number (1-65535).");
}

if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
    throw new Error("DB_PORT must be a valid port number (1-65535).");
}

if (!Number.isInteger(dbPoolMax) || dbPoolMax < 1) {
    throw new Error("DB_POOL_MAX must be a positive integer.");
}

export const env = {
    NODE_ENV: process.env.NODE_ENV || "development",
    PORT: port,
    API_PREFIX: process.env.API_PREFIX || "/api",

    DB_HOST: process.env.DB_HOST || "127.0.0.1",
    DB_PORT: dbPort,
    DB_NAME: process.env.DB_NAME || "mogi_db",
    DB_USER: process.env.DB_USER || "postgres",
    DB_PASSWORD: process.env.DB_PASSWORD || undefined,
    DB_POOL_MAX: dbPoolMax,

    GEMINI_API_KEY: process.env.GEMINI_API_KEY?.trim() || undefined,
    GEMINI_MODEL: process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash",
};