const LOCK_NAMESPACE = 1297046345;
const LOCK_RESOURCE = 1;

export async function acquireMigrationLock(client) {
    if (!client || typeof client.query !== "function") {
        throw new Error("MIG005: A valid PostgreSQL client is required.");
    }

    const result = await client.query(
        `
            SELECT pg_try_advisory_lock($1, $2) AS locked
        `,
        [LOCK_NAMESPACE, LOCK_RESOURCE]
    );

    if (result.rows[0]?.locked !== true) {
        throw new Error(
            "MIG005: Another Migration Runner is already running."
        );
    }

    return true;
}

export async function releaseMigrationLock(client) {
    if (!client || typeof client.query !== "function") {
        throw new Error("MIG005: A valid PostgreSQL client is required.");
    }

    const result = await client.query(
        `
            SELECT pg_advisory_unlock($1, $2) AS unlocked
        `,
        [LOCK_NAMESPACE, LOCK_RESOURCE]
    );

    if (result.rows[0]?.unlocked !== true) {
        throw new Error(
            "MIG005: Failed to release Migration Lock."
        );
    }

    return true;
}
