
import { pool } from "../../../config/database.js";

/**
 * Find an existing role by name.
 */
export async function findRoleByName(roleName, db = pool) {
    if (typeof roleName !== "string" || !roleName.trim()) {
        throw new Error("A valid role name is required.");
    }

    const result = await db.query(
        `
        SELECT
            role_id,
            name,
            description,
            created_at
        FROM public.roles
        WHERE UPPER(name) = UPPER($1)
        LIMIT 1
        `,
        [roleName.trim()]
    );

    return result.rows[0] ?? null;
}

/**
 * Assign an existing role to a user.
 * Duplicate assignments are ignored.
 */
export async function assignRoleToUser(
    userId,
    roleId,
    db = pool
) {
    if (
        typeof userId !== "string" ||
        !userId.trim() ||
        typeof roleId !== "string" ||
        !roleId.trim()
    ) {
        throw new Error("Valid user and role IDs are required.");
    }

    const result = await db.query(
        `
        INSERT INTO public.user_roles (
            user_id,
            role_id,
            assigned_at
        )
        VALUES ($1, $2, NOW())
        ON CONFLICT (user_id, role_id) DO NOTHING
        RETURNING user_id, role_id, assigned_at
        `,
        [userId, roleId]
    );

    return result.rows[0] ?? null;
}

/**
 * Get all roles assigned to a user.
 */
export async function findUserRoles(userId, db = pool) {
    if (typeof userId !== "string" || !userId.trim()) {
        throw new Error("A valid user ID is required.");
    }

    const result = await db.query(
        `
        SELECT
            r.role_id,
            r.name,
            r.description,
            ur.assigned_at
        FROM public.user_roles ur
        INNER JOIN public.roles r
            ON r.role_id = ur.role_id
        WHERE ur.user_id = $1
        ORDER BY r.name ASC
        `,
        [userId]
    );

    return result.rows;
}

/**
 * Check whether a user has a specific role.
 */
export async function userHasRole(
    userId,
    roleName,
    db = pool
) {
    if (
        typeof userId !== "string" ||
        !userId.trim() ||
        typeof roleName !== "string" ||
        !roleName.trim()
    ) {
        throw new Error("Valid user ID and role name are required.");
    }

    const result = await db.query(
        `
        SELECT EXISTS (
            SELECT 1
            FROM public.user_roles ur
            INNER JOIN public.roles r
                ON r.role_id = ur.role_id
            WHERE ur.user_id = $1
              AND UPPER(r.name) = UPPER($2)
        ) AS has_role
        `,
        [userId, roleName.trim()]
    );

    return result.rows[0]?.has_role === true;
}
