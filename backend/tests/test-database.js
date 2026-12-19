import { pool } from "../src/config/database.js";

const client = await pool.connect();

try {
    // Test 1: Parameterized Query
    console.log("\n--- Test 1: Parameterized Query ---");

    const input = "MOGI'; DROP TABLE users; --";

    const parameterResult = await client.query(
        "SELECT $1::text AS received_value",
        [input]
    );

    console.log("Input:", input);
    console.log("Database returned:", parameterResult.rows[0].received_value);

    // Test 2: Transaction COMMIT
    console.log("\n--- Test 2: Transaction COMMIT ---");

    await client.query("BEGIN");

    await client.query(`
        CREATE TEMP TABLE mogi_transaction_test (
            id INTEGER PRIMARY KEY,
            note TEXT NOT NULL
        )
    `);

    await client.query(
        "INSERT INTO mogi_transaction_test (id, note) VALUES ($1, $2)",
        [1, "Committed test"]
    );

    await client.query("COMMIT");

    const committedResult = await client.query(
        "SELECT COUNT(*)::int AS row_count FROM mogi_transaction_test"
    );

    console.log("Rows after COMMIT:", committedResult.rows[0].row_count);

    // Test 3: Transaction ROLLBACK
    console.log("\n--- Test 3: Transaction ROLLBACK ---");

    await client.query("BEGIN");

    await client.query(
        "INSERT INTO mogi_transaction_test (id, note) VALUES ($1, $2)",
        [2, "This row should be rolled back"]
    );

    await client.query("ROLLBACK");

    const rollbackResult = await client.query(
        "SELECT COUNT(*)::int AS row_count FROM mogi_transaction_test"
    );

    console.log("Rows after ROLLBACK:", rollbackResult.rows[0].row_count);

    // Cleanup temporary table
    await client.query("DROP TABLE mogi_transaction_test");

    console.log("\nAll database tests completed.");

} catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Database test failed:", error.message);
    process.exitCode = 1;

} finally {
    client.release();
    await pool.end();
}
