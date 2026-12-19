
import { pool } from "./src/config/database.js";

try {
    const tables = await pool.query(`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_type = 'BASE TABLE'
        ORDER BY table_name
    `);

    console.log("\n--- PUBLIC TABLES ---");
    console.table(tables.rows);

    const migrations = await pool.query(`
        SELECT *
        FROM public.schema_migrations
        ORDER BY version
    `);

    console.log("\n--- MIGRATION HISTORY ---");
    console.table(migrations.rows);

} catch (error) {
    console.error("DATABASE INSPECTION: FAIL");
    console.error(error.message);
    process.exitCode = 1;
} finally {
    await pool.end();
}
