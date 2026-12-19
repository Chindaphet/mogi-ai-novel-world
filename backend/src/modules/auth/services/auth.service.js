
import { pool } from "../../../config/database.js";

import { validateRegisterInput } from "../validators/register.validator.js";
import { validateLoginInput } from "../validators/login.validator.js";

import {
    hashPassword,
    verifyPassword,
} from "./password.service.js";

import {
    createSessionToken,
    hashSessionToken,
    getSessionExpiryDate,
} from "./session.service.js";

import {
    findUserByEmail,
    findUserByUsername,
    createUser,
} from "../repositories/user.repository.js";

import {
    createUserProfile,
    findProfileByUserId,
} from "../repositories/profile.repository.js";

import {
    findRoleByName,
    assignRoleToUser,
    findUserRoles,
} from "../repositories/role.repository.js";

import {
    createSession,
    findActiveSession,
    updateSessionLastUsed,
    revokeSession,
} from "../repositories/session.repository.js";

function createAuthError(message, status = 400, code = "AUTH_ERROR") {
    const error = new Error(message);
    error.status = status;
    error.code = code;
    return error;
}

function publicUser(user, profile = null, roles = []) {
    return {
        userId: user.user_id,
        username: user.username,
        email: user.email,
        status: user.status,
        profile: profile
            ? {
                displayName: profile.display_name,
                avatarUrl: profile.avatar_url,
                bio: profile.bio,
            }
            : null,
        roles: roles.map((role) => role.name),
    };
}

/**
 * Register a new user and create the first session.
 * All database writes use one transaction client.
 */
export async function registerUser(input, options = {}) {
    const dbPool = options.dbPool ?? pool;

    const validation = validateRegisterInput(input);

    if (!validation.valid) {
        throw createAuthError(
            validation.errors.join(" "),
            400,
            "INVALID_REGISTRATION"
        );
    }

    const data = validation.data;

    const client = await dbPool.connect();

    try {
        await client.query("BEGIN");

        const passwordHash = await hashPassword(data.password);

        const user = await createUser(
            {
                username: data.username,
                email: data.email,
                passwordHash,
                status: "ACTIVE",
            },
            client
        );

        const profile = await createUserProfile(
            {
                userId: user.user_id,
                displayName: data.displayName,
            },
            client
        );

        const role = await findRoleByName("USER", client);

        if (!role) {
            throw createAuthError(
                "Required USER role is not configured.",
                500,
                "ROLE_CONFIGURATION_ERROR"
            );
        }

        await assignRoleToUser(
            user.user_id,
            role.role_id,
            client
        );

        const sessionToken = createSessionToken();
        const tokenHash = hashSessionToken(sessionToken);
        const expiresAt = getSessionExpiryDate();

        await createSession(
            {
                userId: user.user_id,
                refreshTokenHash: tokenHash,
                expiresAt,
            },
            client
        );

        await client.query("COMMIT");

        return {
            user: publicUser(user, profile, [role]),
            session: {
                token: sessionToken,
                expiresAt,
            },
        };
    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch {
            // Preserve the original error.
        }

        throw error;
    } finally {
        client.release();
    }
}

/**
 * Login using email or username.
 */
export async function loginUser(input, options = {}) {
    const db = options.db ?? pool;

    const validation = validateLoginInput(input);

    if (!validation.valid) {
        throw createAuthError(
            validation.errors.join(" "),
            400,
            "INVALID_LOGIN_INPUT"
        );
    }

    const { identifier, password } = validation.data;

    const user = identifier.includes("@")
        ? await findUserByEmail(identifier, db)
        : await findUserByUsername(identifier, db);

    if (
        !user ||
        user.status !== "ACTIVE" ||
        !(await verifyPassword(password, user.password_hash))
    ) {
        throw createAuthError(
            "Email/tên người dùng hoặc mật khẩu không chính xác.",
            401,
            "INVALID_CREDENTIALS"
        );
    }

    const sessionToken = createSessionToken();
    const tokenHash = hashSessionToken(sessionToken);
    const expiresAt = getSessionExpiryDate();

    await createSession(
        {
            userId: user.user_id,
            refreshTokenHash: tokenHash,
            expiresAt,
            deviceName: options.deviceName ?? null,
            ipAddress: options.ipAddress ?? null,
            userAgent: options.userAgent ?? null,
        },
        db
    );

    const profile = await findProfileByUserId(user.user_id, db);
    const roles = await findUserRoles(user.user_id, db);

    return {
        user: publicUser(user, profile, roles),
        session: {
            token: sessionToken,
            expiresAt,
        },
    };
}

/**
 * Logout and revoke the current session.
 */
export async function logoutUser(
    { sessionId, userId },
    options = {}
) {
    const db = options.db ?? pool;

    if (
        typeof sessionId !== "string" ||
        !sessionId.trim() ||
        typeof userId !== "string" ||
        !userId.trim()
    ) {
        throw createAuthError(
            "Yêu cầu ID phiên đăng nhập và ID người dùng hợp lệ.",
            400,
            "INVALID_SESSION"
        );
    }

    const revoked = await revokeSession(
        sessionId,
        userId,
        db
    );

    return {
        loggedOut: Boolean(revoked),
    };
}

/**
 * Resolve the current user from a session token.
 */
export async function getCurrentUser(token, options = {}) {
    const db = options.db ?? pool;

    if (typeof token !== "string" || !token.trim()) {
        return null;
    }

    const tokenHash = hashSessionToken(token);

    const session = await findActiveSession(tokenHash, db);

    if (!session) {
        return null;
    }

    const result = await db.query(
        `
        SELECT
            user_id,
            username,
            email,
            status
        FROM public.users
        WHERE user_id = $1
          AND status = 'ACTIVE'
          AND deleted_at IS NULL
        LIMIT 1
        `,
        [session.user_id]
    );

    const user = result.rows[0];

    if (!user) {
        return null;
    }

    const profile = await findProfileByUserId(user.user_id, db);
    const roles = await findUserRoles(user.user_id, db);

    await updateSessionLastUsed(
        session.session_id,
        session.user_id,
        db
    );

    return {
        user: publicUser(user, profile, roles),
        session: {
            sessionId: session.session_id,
            expiresAt: session.expires_at,
        },
    };
}
