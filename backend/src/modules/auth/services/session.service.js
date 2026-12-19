
import {
    randomBytes,
    createHash,
    timingSafeEqual,
} from "node:crypto";

const SESSION_TOKEN_BYTES = 32;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Generate a cryptographically secure session token.
 */
export function createSessionToken() {
    return randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
}

/**
 * Hash a session token using SHA-256.
 * Only the hash should be stored in the database.
 */
export function hashSessionToken(token) {
    if (typeof token !== "string" || token.length === 0) {
        throw new Error("A valid session token is required.");
    }

    return createHash("sha256")
        .update(token, "utf8")
        .digest("hex");
}

/**
 * Verify a session token against its stored SHA-256 hash.
 */
export function verifySessionToken(token, storedHash) {
    if (
        typeof token !== "string" ||
        typeof storedHash !== "string" ||
        !/^[a-f0-9]{64}$/i.test(storedHash)
    ) {
        return false;
    }

    try {
        const actualHash = Buffer.from(
            hashSessionToken(token),
            "hex"
        );

        const expectedHash = Buffer.from(storedHash, "hex");

        return timingSafeEqual(actualHash, expectedHash);
    } catch {
        return false;
    }
}

/**
 * Calculate the session expiration date.
 */
export function getSessionExpiryDate(
    now = new Date(),
    ttlMs = SESSION_TTL_MS
) {
    if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
        throw new Error("Invalid session start date.");
    }

    if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0) {
        throw new Error("Session TTL must be a positive integer.");
    }

    return new Date(now.getTime() + ttlMs);
}

/**
 * Return options for an HttpOnly session cookie.
 */
export function getSessionCookieOptions({
    secure = false,
    maxAge = SESSION_TTL_MS,
} = {}) {
    if (typeof secure !== "boolean") {
        throw new Error("Cookie secure option must be a boolean.");
    }

    if (!Number.isSafeInteger(maxAge) || maxAge <= 0) {
        throw new Error("Cookie maxAge must be a positive integer.");
    }

    return {
        httpOnly: true,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge,
    };
}
