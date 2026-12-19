
import { pool } from "../../../config/database.js";

/**
 * Find an active (not soft-deleted) user by email.
 */
export async function findUserByEmail(email, db = pool) {
    if (typeof email !== "string" || !email.trim()) {
        throw new Error("A valid email is required.");
    }

    const result = await db.query(
        `
        SELECT
            user_id,
            username,
            email,
            password_hash,
            status,
            email_verified_at,
            created_at,
            updated_at
        FROM public.users
        WHERE LOWER(email) = LOWER($1)
          AND deleted_at IS NULL
        LIMIT 1
        `,
        [email.trim()]
    );

    return result.rows[0] ?? null;
}

/**
 * Find an active (not soft-deleted) user by username.
 */
export async function findUserByUsername(username, db = pool) {
    if (typeof username !== "string" || !username.trim()) {
        throw new Error("A valid username is required.");
    }

    const result = await db.query(
        `
        SELECT
            user_id,
            username,
            email,
            password_hash,
            status,
            created_at,
            updated_at
        FROM public.users
        WHERE LOWER(username) = LOWER($1)
          AND deleted_at IS NULL
        LIMIT 1
        `,
        [username.trim()]
    );

    return result.rows[0] ?? null;
}

/**
 * Create a user.
 * Pass a transaction client as the second argument when needed.
 */
export async function createUser(
    {
        username,
        email,
        passwordHash,
        status = "ACTIVE",
    },
    db = pool
) {
    if (typeof username !== "string" || !username.trim()) {
        throw new Error("A valid username is required.");
    }

    if (typeof email !== "string" || !email.trim()) {
        throw new Error("A valid email is required.");
    }

    if (typeof passwordHash !== "string" || !passwordHash.trim()) {
        throw new Error("A valid password hash is required.");
    }

    const result = await db.query(
        `
        INSERT INTO public.users (
            username,
            email,
            password_hash,
            status
        )
        VALUES ($1, $2, $3, $4)
        RETURNING
            user_id,
            username,
            email,
            status,
            created_at,
            updated_at
        `,
        [
            username.trim(),
            email.trim().toLowerCase(),
            passwordHash,
            status,
        ]
    );

    return result.rows[0];
}
