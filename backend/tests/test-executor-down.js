import { executeDownMigration } from "../database/migration/executor.js";
import { fileURLToPath } from "node:url";
const FIXTURE_DIRECTORY = fileURLToPath(
    new URL("./fixtures/migrations/", import.meta.url)
);
const migration = {
    version: "999",
    description: "executor_test",
    downFile: "999_executor_test.down.sql",
};
async function runDownMigration(client, migration) {
    return executeDownMigration(client, migration, {
        migrationsDirectory: FIXTURE_DIRECTORY,
    });
}
function createMockClient(options = {}) {
    const calls = [];
    return {
        calls,
        async query(sql, params) {
            const command = sql.trim();
            calls.push(command);
            if (options.beginFailure && command === "BEGIN") {
                throw new Error("Simulated BEGIN failure.");
            }
            if (options.rollbackFailure && command === "ROLLBACK") {
                throw new Error("Simulated ROLLBACK failure.");
            }
            if (options.commitFailure && command === "COMMIT") {
                throw new Error("Simulated COMMIT connection failure.");
            }

            if (
                options.historyLookupFailure &&
                command.startsWith("SELECT") &&
                command.includes("FROM public.schema_migrations")
            ) {
                throw new Error("Simulated history lookup failure.");
            }

            if (
                command.startsWith("SELECT") &&
                command.includes("FROM public.schema_migrations")
            ) {
                if (options.noHistory) {
                    return { rows: [], rowCount: 0 };
                }

                return {
                    rows: [{
                        version: "999",
                        description: options.description ?? "executor_test",
                        checksum: "a".repeat(64),
                        execution_time_ms: 10,
                    }],
                    rowCount: 1,
                };
            }

            if (options.sqlFailure && command === "SELECT 1;") {
                throw new Error("Simulated DOWN SQL failure.");
            }
            if (command.startsWith("DELETE FROM public.schema_migrations")) {
                if (options.deleteFailure) {
                    throw new Error("Simulated history delete failure.");
                }
                return {
                    rows: [{ version: "999" }],
                    rowCount: 1,
                };
            }
            return { rows: [], rowCount: 1 };
        },
    };
}

// Test 1: Successful DOWN Migration
console.log("\n--- Test 1: Successful DOWN Migration ---");

const successClient = createMockClient();
const result = await runDownMigration(successClient, migration);

console.log("Result:", result);
console.log("Commands:", successClient.calls);

if (
    !successClient.calls.includes("BEGIN") ||
    !successClient.calls.includes("SELECT 1;") ||
    !successClient.calls.some((command) =>
        command.startsWith("DELETE FROM public.schema_migrations")
    ) ||
    !successClient.calls.includes("COMMIT") ||
    successClient.calls.includes("ROLLBACK")
) {
    throw new Error("Successful DOWN Migration test failed.");
}

console.log("PASS: Successful DOWN Migration");

// Test 2: History Not Found
console.log("\n--- Test 2: History Not Found ---");

const noHistoryClient = createMockClient({ noHistory: true });

try {
    await runDownMigration(noHistoryClient, migration);
    throw new Error("Expected missing history error did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG009:")) {
        throw error;
    }

    if (
        noHistoryClient.calls.includes("SELECT 1;") ||
        noHistoryClient.calls.some((command) =>
            command.startsWith("DELETE FROM public.schema_migrations")
        ) ||
        !noHistoryClient.calls.includes("ROLLBACK")
    ) {
        throw new Error("History Not Found test failed.");
    }

    console.log("PASS: Missing History rejected");
}
// Test 3: Description Mismatch
console.log("\n--- Test 3: Description Mismatch ---");

const mismatchClient = createMockClient({
    description: "wrong_description",
});

try {
    await runDownMigration(mismatchClient, migration);
    throw new Error("Expected description mismatch error did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG009:")) {
        throw error;
    }

    if (
        mismatchClient.calls.includes("SELECT 1;") ||
        mismatchClient.calls.some((command) =>
            command.startsWith("DELETE FROM public.schema_migrations")
        ) ||
        !mismatchClient.calls.includes("ROLLBACK")
    ) {
        throw new Error("Description Mismatch test failed.");
    }

    console.log("PASS: Description mismatch rejected");
}
// Test 3: Baseline Cannot Be Rolled Back
console.log("\n--- Test 3: Baseline Protection ---");

const baselineClient = createMockClient();

try {
    await executeDownMigration(baselineClient, {
        version: "001",
        description: "schema_migrations",
        downFile: "001_schema_migrations.down.sql",
    });

    throw new Error("Expected baseline protection error did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG010:")) {
        throw error;
    }

    if (baselineClient.calls.length !== 0) {
        throw new Error("Baseline protection test failed.");
    }

    console.log("PASS: Baseline rollback rejected");
}

// Test 4: DOWN SQL Failure
console.log("\n--- Test 4: DOWN SQL Failure ---");

const failureClient = createMockClient({ sqlFailure: true });

try {
    await runDownMigration(failureClient, migration);
    throw new Error("Expected DOWN SQL failure did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG006:")) {
        throw error;
    }

    if (
        !failureClient.calls.includes("ROLLBACK") ||
        failureClient.calls.some((command) =>
            command.startsWith("DELETE FROM public.schema_migrations")
        )
    ) {
        throw new Error("DOWN SQL failure test failed.");
    }

    console.log("PASS: DOWN SQL failure triggered ROLLBACK");
}
// Test 6: COMMIT Failure
console.log("\n--- Test 6: COMMIT Failure ---");

const commitFailureClient = createMockClient({
    commitFailure: true,
});

try {
    await runDownMigration(commitFailureClient, migration);
    throw new Error("Expected COMMIT failure did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG010:")) {
        throw error;
    }

    if (
        !commitFailureClient.calls.includes("COMMIT") ||
        commitFailureClient.calls.includes("ROLLBACK")
    ) {
        throw new Error("DOWN COMMIT Failure test failed.");
    }

    console.log("Expected error:", error.message);
    console.log("Commands:", commitFailureClient.calls);
    console.log("PASS: DOWN COMMIT failure reported as uncertain outcome");
}
// Test 7: BEGIN Failure
console.log("\n--- Test 7: BEGIN Failure ---");

const beginFailureClient = createMockClient({
    beginFailure: true,
});

try {
    await runDownMigration(beginFailureClient, migration);
    throw new Error("Expected BEGIN failure did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG004:")) {
        throw error;
    }

    if (
        !beginFailureClient.calls.includes("BEGIN") ||
        beginFailureClient.calls.includes("ROLLBACK") ||
        beginFailureClient.calls.some((command) =>
            command.includes("FROM public.schema_migrations")
        )
    ) {
        throw new Error("BEGIN Failure test failed.");
    }

    console.log("Expected error:", error.message);
    console.log("PASS: BEGIN failure handled correctly");
}
// Test 8: History Lookup Failure
console.log("\n--- Test 8: History Lookup Failure ---");

const lookupFailureClient = createMockClient({
    historyLookupFailure: true,
});

try {
    await runDownMigration(lookupFailureClient, migration);
    throw new Error("Expected history lookup failure did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG009:")) {
        throw error;
    }

    if (
        !lookupFailureClient.calls.includes("ROLLBACK") ||
        lookupFailureClient.calls.includes("SELECT 1;") ||
        lookupFailureClient.calls.some((command) =>
            command.startsWith("DELETE FROM public.schema_migrations")
        )
    ) {
        throw new Error("History Lookup Failure test failed.");
    }

    console.log("Expected error:", error.message);
    console.log("PASS: History lookup failure triggered ROLLBACK");
}
// Test 9: History Delete Failure
console.log("\n--- Test 9: History Delete Failure ---");

const deleteFailureClient = createMockClient({
    deleteFailure: true,
});

try {
    await runDownMigration(deleteFailureClient, migration);
    throw new Error("Expected history delete failure did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG007:")) {
        throw error;
    }

    if (
        !deleteFailureClient.calls.some((command) =>
            command.startsWith("DELETE FROM public.schema_migrations")
        ) ||
        !deleteFailureClient.calls.includes("ROLLBACK") ||
        deleteFailureClient.calls.includes("COMMIT")
    ) {
        throw new Error("History Delete Failure test failed.");
    }

    console.log("Expected error:", error.message);
    console.log("PASS: History delete failure triggered ROLLBACK");
}
// Test 10: ROLLBACK Failure
console.log("\n--- Test 10: ROLLBACK Failure ---");

const rollbackFailureClient = createMockClient({
    sqlFailure: true,
    rollbackFailure: true,
});

try {
    await runDownMigration(rollbackFailureClient, migration);
    throw new Error("Expected ROLLBACK failure did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG010:")) {
        throw error;
    }

    if (
        !rollbackFailureClient.calls.includes("ROLLBACK") ||
        rollbackFailureClient.calls.includes("COMMIT")
    ) {
        throw new Error("ROLLBACK Failure test failed.");
    }

    console.log("Expected error:", error.message);
    console.log("PASS: ROLLBACK failure handled correctly");
}
console.log("\nAll Executor DOWN tests passed.");
