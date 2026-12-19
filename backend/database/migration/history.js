import { pool } from "../../src/config/database.js";

export async function getAppliedMigrations() {
    const result = await pool.query(`
        SELECT
            version,
            description,
            checksum,
            executed_at,
            execution_time_ms
        FROM public.schema_migrations
        ORDER BY version ASC
    `);

    return result.rows;
}

export async function getMigrationByVersion(version) {
    if (typeof version !== "string" || !/^\d{3,}$/.test(version)) {
        throw new Error("Invalid migration version.");
    }

    const result = await pool.query(
        `
            SELECT
                version,
                description,
                checksum,
                executed_at,
                execution_time_ms
            FROM public.schema_migrations
            WHERE version = $1
        `,
        [version]
    );

    return result.rows[0] ?? null;
}

export async function recordMigration(data, client) {
    if (!client || typeof client.query !== "function") {
        throw new Error("A valid PostgreSQL client is required.");
    }

    const {
        version,
        description,
        checksum,
        executionTimeMs,
    } = data ?? {};

    if (typeof version !== "string" || !/^\d{3,}$/.test(version)) {
        throw new Error("Invalid migration version.");
    }

    if (typeof description !== "string" || description.trim() === "") {
        throw new Error("Migration description is required.");
    }

    if (
        typeof checksum !== "string" ||
        !/^[a-f0-9]{64}$/.test(checksum)
    ) {
        throw new Error("Invalid migration checksum.");
    }

    if (
        !Number.isSafeInteger(executionTimeMs) ||
        executionTimeMs < 0
    ) {
        throw new Error("Invalid migration execution time.");
    }

    const result = await client.query(
        `
            INSERT INTO public.schema_migrations (
                version,
                description,
                checksum,
                execution_time_ms
            )
            VALUES ($1, $2, $3, $4)
            RETURNING
                version,
                description,
                checksum,
                executed_at,
                execution_time_ms
        `,
        [version, description.trim(), checksum, executionTimeMs]
    );

    return result.rows[0];
}

export async function removeMigrationRecord(version, client) {
    if (!client || typeof client.query !== "function") {
        throw new Error("A valid PostgreSQL client is required.");
    }

    if (typeof version !== "string" || !/^\d{3,}$/.test(version)) {
        throw new Error("Invalid migration version.");
    }

    const result = await client.query(
        `
            DELETE FROM public.schema_migrations
            WHERE version = $1
            RETURNING version
        `,
        [version]
    );

    if (result.rowCount === 0) {
        throw new Error(
            `Migration history not found for version ${version}.`
        );
    }

    return result.rows[0];
}
