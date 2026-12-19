
import { pool } from "./src/config/database.js";

try {
    const columns = await pool.query(`
        SELECT
            table_name,
            ordinal_position,
            column_name,
            data_type,
            character_maximum_length,
            is_nullable,
            column_default
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name IN (
              'conversations',
              'conversation_messages'
          )
        ORDER BY table_name, ordinal_position
    `);

    console.log("\n--- CONVERSATION TABLE COLUMNS ---");
    console.table(columns.rows);

    const constraints = await pool.query(`
        SELECT
            tc.table_name,
            tc.constraint_name,
            tc.constraint_type
        FROM information_schema.table_constraints tc
        WHERE tc.table_schema = 'public'
          AND tc.table_name IN (
              'conversations',
              'conversation_messages'
          )
        ORDER BY tc.table_name, tc.constraint_type;
    `);

    console.log("\n--- CONVERSATION CONSTRAINTS ---");
    console.table(constraints.rows);

} catch (error) {
    console.error("SCHEMA INSPECTION: FAIL");
    console.error(error.message);
    process.exitCode = 1;
} finally {
    await pool.end();
}
