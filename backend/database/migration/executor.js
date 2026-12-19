import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const FIXTURE_DIRECTORY = fileURLToPath(
    new URL("./fixtures/migrations/", import.meta.url)
);
import { performance } from "node:perf_hooks";
import { calculateChecksum } from "./checksum.js";
import { recordMigration, removeMigrationRecord } from "./history.js";

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);

function resolveMigrationPath(filename, migrationsDirectory) {
    const directory = migrationsDirectory
        ? path.resolve(migrationsDirectory)
        : path.resolve(currentDirectory, "../migrations");

    return path.join(directory, filename);
}
function validateMigrationDefinition(migration, direction) {
    const fileProperty = direction === "up" ? "upFile" : "downFile";
    const fileSuffix = direction === "up" ? "up" : "down";

    if (
        !migration ||
        typeof migration.version !== "string" ||
        !/^\d{3,}$/.test(migration.version) ||
        !/^(?!0+$)\d{3,}$/.test(migration.version) ||
        BigInt(migration.version).toString().padStart(3, "0") !== migration.version ||
        typeof migration.description !== "string" ||
        !/^[a-z0-9_]+$/.test(migration.description) ||
        typeof migration[fileProperty] !== "string" ||
        migration[fileProperty] !==
            `${migration.version}_${migration.description}.${fileSuffix}.sql`
    ) {
        throw new Error(
            `MIG001: Invalid ${direction.toUpperCase()} migration definition.`
        );
    }
}
export async function executeUpMigration(
    client,
    migration,
    options = {}
) {
    if (!client || typeof client.query !== "function") {
        throw new Error("MIG006: A valid PostgreSQL client is required.");
    }
    validateMigrationDefinition(migration, "up");
    const migrationPath = resolveMigrationPath(
        migration.upFile,
        options.migrationsDirectory
    );
    let sql;
    try {
        sql = await fs.readFile(migrationPath, "utf8");
    } catch (error) {
        throw new Error(
            `MIG001: Cannot read UP migration ${migration.version}: ${error.message}`,
            { cause: error }
        );
    }

    if (sql.trim() === "") {
        throw new Error(
            `MIG001: UP migration ${migration.version} is empty.`
        );
    }

    const checksum = await calculateChecksum(migrationPath);

    let transactionStarted = false;
    let stage = "begin";

    try {
        await client.query("BEGIN");
        transactionStarted = true;
        stage = "sql";

        const startedAt = performance.now();

        await client.query(sql);

        const executionTimeMs = Math.max(
            0,
            Math.round(performance.now() - startedAt)
        );
        stage = "history";
        try {
            await recordMigration(
                {
                    version: migration.version,
                    description: migration.description,
                    checksum,
                    executionTimeMs,
                },
                client
            );
        } catch (error) {
            throw new Error(
                `MIG007: History recording failed: ${error.message}`,
                { cause: error }
            );
        }
        stage = "commit";
        await client.query("COMMIT");
        transactionStarted = false;

        return {
            version: migration.version,
            checksum,
            executionTimeMs,
        };

        } catch (error) {
        if (stage === "commit") {
            throw new Error(
                `MIG010: UP migration ${migration.version} COMMIT outcome is uncertain: ${error.message}`,
                { cause: error }
            );
        }

        if (transactionStarted) {
            try {
                await client.query("ROLLBACK");
                transactionStarted = false;
            } catch (rollbackError) {
                throw new Error(
                    `MIG010: UP migration ${migration.version} rollback failed: ${rollbackError.message}`,
                    { cause: rollbackError }
                );
            }
        }

        if (error.message.startsWith("MIG007:")) {
            throw error;
        }

        if (stage === "begin") {
            throw new Error(
                `MIG004: Cannot begin UP migration ${migration.version}: ${error.message}`,
                { cause: error }
            );
        }

        throw new Error(
            `MIG006: UP migration ${migration.version} failed: ${error.message}`,
            { cause: error }
        );
    }
}

export async function executeDownMigration(
    client,
    migration,
    options = {}
) {
    if (!client || typeof client.query !== "function") {
        throw new Error("MIG006: A valid PostgreSQL client is required.");
    }

    validateMigrationDefinition(migration, "down");

    const numericVersion = BigInt(migration.version);

    if (numericVersion >= 1n && numericVersion <= 6n) {
        throw new Error(
            `MIG010: Baseline migration ${migration.version} cannot be rolled back.`
        );
    }

    const migrationPath = resolveMigrationPath(
        migration.downFile,
        options.migrationsDirectory
    );

    let sql;

    try {
        sql = await fs.readFile(migrationPath, "utf8");
    } catch (error) {
        throw new Error(
            `MIG001: Cannot read DOWN migration ${migration.version}: ${error.message}`,
            { cause: error }
        );
    }

    if (sql.trim() === "") {
        throw new Error(
            `MIG001: DOWN migration ${migration.version} is empty.`
        );
    }

    let transactionStarted = false;
    let stage = "begin";

    try {
        await client.query("BEGIN");
        transactionStarted = true;

        stage = "history_lookup";

        const historyResult = await client.query(
            `
                SELECT
                    version,
                    description,
                    checksum,
                    execution_time_ms
                FROM public.schema_migrations
                WHERE version = $1
                FOR UPDATE
            `,
            [migration.version]
        );

        const history = historyResult.rows[0];

        if (!history) {
            throw new Error(
                `MIG009: Migration history not found for version ${migration.version}.`
            );
        }

        if (history.description !== migration.description) {
            throw new Error(
                `MIG009: Migration description mismatch for version ${migration.version}.`
            );
        }

        if (
            typeof history.checksum !== "string" ||
            !/^[a-f0-9]{64}$/.test(history.checksum) ||
            history.execution_time_ms === null ||
            history.execution_time_ms === undefined ||
            !Number.isSafeInteger(Number(history.execution_time_ms)) ||
            Number(history.execution_time_ms) < 0
        ) {
            throw new Error(
                `MIG009: Migration ${migration.version} is not an eligible applied migration.`
            );
        }

        stage = "sql";
        await client.query(sql);

        stage = "history_delete";

        await removeMigrationRecord(migration.version, client);

        stage = "commit";
        await client.query("COMMIT");
        transactionStarted = false;

        return {
            version: migration.version,
            rolledBack: true,
        };

    } catch (error) {
        if (stage === "commit") {
            throw new Error(
                `MIG010: DOWN migration ${migration.version} COMMIT outcome is uncertain: ${error.message}`,
                { cause: error }
            );
        }

        if (transactionStarted) {
            try {
                await client.query("ROLLBACK");
                transactionStarted = false;
            } catch (rollbackError) {
                throw new Error(
                    `MIG010: DOWN migration ${migration.version} rollback failed: ${rollbackError.message}`,
                    { cause: rollbackError }
                );
            }
        }

        if (stage === "begin") {
            throw new Error(
                `MIG004: Cannot begin DOWN migration ${migration.version}: ${error.message}`,
                { cause: error }
            );
        }

        if (stage === "history_lookup") {
            if (error.message.startsWith("MIG009:")) {
                throw error;
            }

            throw new Error(
                `MIG009: Cannot verify migration history ${migration.version}: ${error.message}`,
                { cause: error }
            );
        }

        if (stage === "sql") {
            throw new Error(
                `MIG006: DOWN migration ${migration.version} failed: ${error.message}`,
                { cause: error }
            );
        }

        if (stage === "history_delete") {
            throw new Error(
                `MIG007: Failed to remove migration history ${migration.version}: ${error.message}`,
                { cause: error }
            );
        }

        throw new Error(
            `MIG010: Unexpected DOWN migration state at stage ${stage}: ${error.message}`,
            { cause: error }
        );
    }
}
