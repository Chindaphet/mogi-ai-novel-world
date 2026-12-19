import { getCurrentUser } from "../services/auth.service.js";

const SESSION_COOKIE_NAME = "mogi_session";

/**
 * Read a cookie value from the Cookie request header.
 */
function getCookieValue(req, name) {
    const cookieHeader = req.headers.cookie;

    if (typeof cookieHeader !== "string" || !cookieHeader) {
        return null;
    }

    const cookies = cookieHeader.split(";");

    for (const cookie of cookies) {
        const separatorIndex = cookie.indexOf("=");

        if (separatorIndex < 0) {
            continue;
        }

        const cookieName = cookie.slice(0, separatorIndex).trim();

        if (cookieName !== name) {
            continue;
        }

        const rawValue = cookie.slice(separatorIndex + 1).trim();

        try {
            return decodeURIComponent(rawValue);
        } catch {
            return null;
        }
    }

    return null;
}

/**
 * Create authentication middleware with an injectable user resolver.
 */
export function createAuthMiddleware(
    resolveCurrentUser = getCurrentUser
) {
    if (typeof resolveCurrentUser !== "function") {
        throw new TypeError("resolveCurrentUser must be a function.");
    }

    return async function requireAuth(req, res, next) {
        try {
            const token = getCookieValue(
                req,
                SESSION_COOKIE_NAME
            );

            if (!token) {
                return res.status(401).json({
                    success: false,
                    message: "Yêu cầu xác thực.",
                });
            }

            const auth = await resolveCurrentUser(token);

            if (!auth) {
                return res.status(401).json({
                    success: false,
                    message: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.",
                });
            }

            req.auth = auth;

            return next();
        } catch (error) {
            return next(error);
        }
    };
}

/**
 * Default middleware used by application routes.
 */
export const requireAuth = createAuthMiddleware();