import {
    executeUpMigration,
    executeDownMigration,
} from "../database/migration/executor.js";

const invalidCases = [
    {
        name: "Non-canonical version 0007",
        migration: {
            version: "0007",
            description: "executor_test",
            upFile: "0007_executor_test.up.sql",
            downFile: "0007_executor_test.down.sql",
        },
    },
    {
        name: "Unsafe description",
        migration: {
            version: "007",
            description: "../test",
            upFile: "007_../test.up.sql",
            downFile: "007_../test.down.sql",
        },
    },
    {
        name: "Filename mismatch",
        migration: {
            version: "007",
            description: "executor_test",
            upFile: "007_wrong_name.up.sql",
            downFile: "007_wrong_name.down.sql",
        },
    },
];

const mockClient = {
    calls: [],
    async query(sql) {
        this.calls.push(sql.trim());
        return { rows: [], rowCount: 0 };
    },
};

for (const testCase of invalidCases) {
    console.log(`\n--- ${testCase.name} ---`);

    for (const direction of ["up", "down"]) {
        const migration = testCase.migration;
        const client = mockClient;

        try {
            if (direction === "up") {
                await executeUpMigration(client, migration);
            } else {
                await executeDownMigration(client, migration);
            }

            throw new Error(
                `${direction.toUpperCase()} unexpectedly accepted invalid migration.`
            );
        } catch (error) {
            if (!error.message.startsWith("MIG001:")) {
                throw error;
            }

            console.log(`${direction.toUpperCase()}: PASS - ${error.message}`);
        }
    }
}

if (mockClient.calls.length !== 0) {
    throw new Error("Validation tests unexpectedly executed database commands.");
}

console.log("\nAll Executor Validation tests passed.");
