
import { pool } from "./src/config/database.js";

try {
    const result = await pool.query(`
        SELECT
            column_name,
            data_type,
            character_maximum_length,
            is_nullable,
            column_default
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'schema_migrations'
        ORDER BY ordinal_position
    `);

    console.log("\n--- SCHEMA MIGRATIONS STRUCTURE ---");
    console.table(result.rows);

    const constraints = await pool.query(`
        SELECT
            conname AS constraint_name,
            pg_get_constraintdef(oid) AS definition
        FROM pg_constraint
        WHERE conrelid = 'public.schema_migrations'::regclass
        ORDER BY conname
    `);

    console.log("\n--- SCHEMA MIGRATIONS CONSTRAINTS ---");
    console.table(constraints.rows);

} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    await pool.end();
}
