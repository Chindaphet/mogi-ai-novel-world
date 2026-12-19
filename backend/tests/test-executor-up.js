import { executeUpMigration } from "../database/migration/executor.js";
import { fileURLToPath } from "node:url";
const FIXTURE_DIRECTORY = fileURLToPath(
    new URL("./fixtures/migrations/", import.meta.url)
);
const migration = {
    version: "999",
    description: "executor_test",
    upFile: "999_executor_test.up.sql",
    downFile: "999_executor_test.down.sql",
};
async function runUpMigration(client, migration) {
    return executeUpMigration(client, migration, {
        migrationsDirectory: FIXTURE_DIRECTORY,
    });
}
function createMockClient(options = {}) {
    const calls = [];
    return {
        calls,
        async query(sql) {
            const command = sql.trim();
            calls.push(command);

            if (options.beginFailure && command === "BEGIN") {
                throw new Error("Simulated BEGIN failure.");
            }

            if (options.rollbackFailure && command === "ROLLBACK") {
                throw new Error("Simulated ROLLBACK failure.");
            }

            if (options.sqlFailure && command === "SELECT 1;") {
                throw new Error("Simulated SQL execution failure.");
            }

            if (
                options.historyRecordFailure &&
                command.startsWith("INSERT INTO public.schema_migrations")
            ) {
                throw new Error("Simulated history record failure.");
            }

            if (options.commitFailure && command === "COMMIT") {
                throw new Error("Simulated COMMIT connection failure.");
            }

            if (command.startsWith("INSERT INTO public.schema_migrations")) {
                return {
                    rows: [{
                        version: "999",
                        description: "executor_test",
                    }],
                    rowCount: 1,
                };
            }

            return { rows: [], rowCount: 1 };
        },
    };
}

// Test 1: Successful UP Migration
console.log("\n--- Test 1: Successful UP Migration ---");
const successClient = createMockClient();
const result = await runUpMigration(
    successClient,
    migration
);

console.log("Result:", result);
console.log("Commands:", successClient.calls);

if (
    !successClient.calls.includes("BEGIN") ||
    !successClient.calls.includes("SELECT 1;") ||
    !successClient.calls.some((command) =>
        command.startsWith("INSERT INTO public.schema_migrations")
    ) ||
    !successClient.calls.includes("COMMIT") ||
    successClient.calls.includes("ROLLBACK")
) {
    throw new Error("Successful UP Migration test failed.");
}

console.log("PASS: Successful UP Migration");

// Test 2: SQL Execution Failure
console.log("\n--- Test 2: SQL Execution Failure ---");
const failureClient = createMockClient({ sqlFailure: true });
try {
    await runUpMigration(failureClient, migration);
    throw new Error("Expected migration failure did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG006:")) {
        throw error;
    }

    if (!failureClient.calls.includes("ROLLBACK")) {
        throw new Error("ROLLBACK was not executed.");
    }

    console.log("Expected error:", error.message);
    console.log("Commands:", failureClient.calls);
    console.log("PASS: Failed migration triggered ROLLBACK");
}
// Test 3: COMMIT Failure
console.log("\n--- Test 3: COMMIT Failure ---");

const commitFailureClient = createMockClient({
    commitFailure: true,
});

try {
    await runUpMigration(commitFailureClient, migration);
    throw new Error("Expected COMMIT failure did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG010:")) {
        throw error;
    }

    if (
        !commitFailureClient.calls.includes("COMMIT") ||
        commitFailureClient.calls.includes("ROLLBACK")
    ) {
        throw new Error("COMMIT Failure test failed.");
    }

    console.log("Expected error:", error.message);
    console.log("Commands:", commitFailureClient.calls);
    console.log("PASS: COMMIT failure reported as uncertain outcome");
}

// Test 4: BEGIN Failure
console.log("\n--- Test 4: BEGIN Failure ---");

const beginFailureClient = createMockClient({
    beginFailure: true,
});

try {
    await runUpMigration(beginFailureClient, migration);
    throw new Error("Expected BEGIN failure did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG004:")) {
        throw error;
    }

    if (
        !beginFailureClient.calls.includes("BEGIN") ||
        beginFailureClient.calls.includes("ROLLBACK") ||
        beginFailureClient.calls.includes("SELECT 1;")
    ) {
        throw new Error("BEGIN Failure test failed.");
    }

    console.log("Expected error:", error.message);
    console.log("Commands:", beginFailureClient.calls);
    console.log("PASS: BEGIN failure handled correctly");
}

// Test 5: History Record Failure
console.log("\n--- Test 5: History Record Failure ---");

const historyFailureClient = createMockClient({
    historyRecordFailure: true,
});

try {
    await runUpMigration(historyFailureClient, migration);
    throw new Error("Expected history record failure did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG007:")) {
        throw error;
    }

    if (
        !historyFailureClient.calls.includes("BEGIN") ||
        !historyFailureClient.calls.includes("SELECT 1;") ||
        !historyFailureClient.calls.some((command) =>
            command.startsWith("INSERT INTO public.schema_migrations")
        ) ||
        !historyFailureClient.calls.includes("ROLLBACK") ||
        historyFailureClient.calls.includes("COMMIT")
    ) {
        throw new Error("History Record Failure test failed.");
    }

    console.log("Expected error:", error.message);
    console.log("Commands:", historyFailureClient.calls);
    console.log("PASS: History record failure triggered ROLLBACK");
}

// Test 6: ROLLBACK Failure
console.log("\n--- Test 6: ROLLBACK Failure ---");

const rollbackFailureClient = createMockClient({
    sqlFailure: true,
    rollbackFailure: true,
});

try {
    await runUpMigration(rollbackFailureClient, migration);
    throw new Error("Expected ROLLBACK failure did not occur.");
} catch (error) {
    if (!error.message.startsWith("MIG010:")) {
        throw error;
    }

    if (
        !rollbackFailureClient.calls.includes("BEGIN") ||
        !rollbackFailureClient.calls.includes("SELECT 1;") ||
        !rollbackFailureClient.calls.includes("ROLLBACK") ||
        rollbackFailureClient.calls.includes("COMMIT")
    ) {
        throw new Error("ROLLBACK Failure test failed.");
    }

    console.log("Expected error:", error.message);
    console.log("Commands:", rollbackFailureClient.calls);
    console.log("PASS: ROLLBACK failure handled correctly");
}

console.log("\nAll Executor UP tests passed.");
