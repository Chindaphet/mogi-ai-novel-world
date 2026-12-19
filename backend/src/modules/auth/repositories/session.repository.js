
import { pool } from "../../../config/database.js";

/**
 * Create a new user session.
 * Pass a transaction client as the second argument when needed.
 */
export async function createSession(
    {
        userId,
        refreshTokenHash,
        expiresAt,
        deviceName = null,
        ipAddress = null,
        userAgent = null,
    },
    db = pool
) {
    if (typeof userId !== "string" || !userId.trim()) {
        throw new Error("A valid user ID is required.");
    }

    if (
        typeof refreshTokenHash !== "string" ||
        !/^[a-f0-9]{64}$/i.test(refreshTokenHash)
    ) {
        throw new Error("A valid session token hash is required.");
    }

    if (
        !(expiresAt instanceof Date) ||
        Number.isNaN(expiresAt.getTime()) ||
        expiresAt.getTime() <= Date.now()
    ) {
        throw new Error("A valid future expiration date is required.");
    }

    const result = await db.query(
        `
        INSERT INTO public.user_sessions (
            user_id,
            refresh_token_hash,
            expires_at,
            device_name,
            ip_address,
            user_agent
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING
            session_id,
            user_id,
            expires_at,
            token_version,
            created_at
        `,
        [
            userId,
            refreshTokenHash,
            expiresAt,
            deviceName,
            ipAddress,
            userAgent,
        ]
    );

    return result.rows[0];
}

/**
 * Find a session that has not been revoked or expired.
 */
export async function findActiveSession(
    refreshTokenHash,
    db = pool
) {
    if (
        typeof refreshTokenHash !== "string" ||
        !/^[a-f0-9]{64}$/i.test(refreshTokenHash)
    ) {
        return null;
    }

    const result = await db.query(
        `
        SELECT
            session_id,
            user_id,
            refresh_token_hash,
            token_version,
            expires_at,
            last_used_at,
            created_at
        FROM public.user_sessions
        WHERE refresh_token_hash = $1
          AND revoked_at IS NULL
          AND expires_at > NOW()
        LIMIT 1
        `,
        [refreshTokenHash]
    );

    return result.rows[0] ?? null;
}

/**
 * Update last_used_at for an active session.
 */
export async function updateSessionLastUsed(
    sessionId,
    userId,
    db = pool
) {
    if (
        typeof sessionId !== "string" ||
        !sessionId.trim() ||
        typeof userId !== "string" ||
        !userId.trim()
    ) {
        throw new Error("Valid session and user IDs are required.");
    }

    const result = await db.query(
        `
        UPDATE public.user_sessions
        SET last_used_at = NOW()
        WHERE session_id = $1
          AND user_id = $2
          AND revoked_at IS NULL
          AND expires_at > NOW()
        RETURNING
            session_id,
            user_id,
            last_used_at
        `,
        [sessionId, userId]
    );

    return result.rows[0] ?? null;
}

/**
 * Revoke one session belonging to a specific user.
 */
export async function revokeSession(
    sessionId,
    userId,
    db = pool
) {
    if (
        typeof sessionId !== "string" ||
        !sessionId.trim() ||
        typeof userId !== "string" ||
        !userId.trim()
    ) {
        throw new Error("Valid session and user IDs are required.");
    }

    const result = await db.query(
        `
        UPDATE public.user_sessions
        SET revoked_at = NOW()
        WHERE session_id = $1
          AND user_id = $2
          AND revoked_at IS NULL
        RETURNING session_id, revoked_at
        `,
        [sessionId, userId]
    );

    return result.rows[0] ?? null;
}

/**
 * Revoke all active sessions belonging to a user.
 */
export async function revokeAllUserSessions(
    userId,
    db = pool
) {
    if (typeof userId !== "string" || !userId.trim()) {
        throw new Error("A valid user ID is required.");
    }

    const result = await db.query(
        `
        UPDATE public.user_sessions
        SET revoked_at = NOW()
        WHERE user_id = $1
          AND revoked_at IS NULL
        RETURNING session_id
        `,
        [userId]
    );

    return result.rowCount;
}
