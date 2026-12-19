
import { pool } from "./src/config/database.js";

try {
    const constraints = await pool.query(`
        SELECT
            conrelid::regclass AS table_name,
            conname AS constraint_name,
            pg_get_constraintdef(oid) AS definition
        FROM pg_constraint
        WHERE conrelid IN (
            'public.conversations'::regclass,
            'public.conversation_messages'::regclass
        )
        ORDER BY conrelid::regclass::text, conname;
    `);

    console.log("\n--- CONSTRAINT DEFINITIONS ---");
    console.table(constraints.rows);

    const indexes = await pool.query(`
        SELECT
            tablename,
            indexname,
            indexdef
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename IN (
              'conversations',
              'conversation_messages'
          )
        ORDER BY tablename, indexname;
    `);

    console.log("\n--- CONVERSATION INDEXES ---");
    console.table(indexes.rows);

} catch (error) {
    console.error("INSPECTION: FAIL");
    console.error(error.message);
    process.exitCode = 1;
} finally {
    await pool.end();
}
