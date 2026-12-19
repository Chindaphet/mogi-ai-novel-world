
import { pool } from "../../../config/database.js";

export async function createUserProfile(
    {
        userId,
        displayName = null,
        avatarUrl = null,
        bio = null,
    },
    db = pool
) {
    if (typeof userId !== "string" || !userId.trim()) {
        throw new Error("A valid user ID is required.");
    }

    if (
        displayName !== null &&
        typeof displayName !== "string"
    ) {
        throw new Error("Display name must be a string or null.");
    }

    if (
        avatarUrl !== null &&
        typeof avatarUrl !== "string"
    ) {
        throw new Error("Avatar URL must be a string or null.");
    }

    if (bio !== null && typeof bio !== "string") {
        throw new Error("Bio must be a string or null.");
    }

    const result = await db.query(
        `
        INSERT INTO public.user_profiles (
            user_id,
            display_name,
            avatar_url,
            bio
        )
        VALUES ($1, $2, $3, $4)
        RETURNING
            profile_id,
            user_id,
            display_name,
            avatar_url,
            bio,
            created_at,
            updated_at
        `,
        [
            userId.trim(),
            displayName?.trim() || null,
            avatarUrl?.trim() || null,
            bio?.trim() || null,
        ]
    );

    return result.rows[0];
}

export async function findProfileByUserId(
    userId,
    db = pool
) {
    if (typeof userId !== "string" || !userId.trim()) {
        throw new Error("A valid user ID is required.");
    }

    const result = await db.query(
        `
        SELECT
            profile_id,
            user_id,
            display_name,
            avatar_url,
            bio,
            created_at,
            updated_at
        FROM public.user_profiles
        WHERE user_id = $1
        LIMIT 1
        `,
        [userId.trim()]
    );

    return result.rows[0] ?? null;
}
