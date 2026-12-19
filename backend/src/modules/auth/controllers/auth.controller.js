
import {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
} from "../services/auth.service.js";

import {
    getSessionCookieOptions,
} from "../services/session.service.js";

const SESSION_COOKIE_NAME = "mogi_session";

function getCookieOptions() {
    return getSessionCookieOptions({
        secure: process.env.NODE_ENV === "production",
    });
}

/**
 * POST /api/auth/register
 */
export async function register(req, res, next) {
    try {
        const result = await registerUser(req.body);

        res.cookie(
            SESSION_COOKIE_NAME,
            result.session.token,
            getCookieOptions()
        );

        return res.status(201).json({
            success: true,
            message: "Đăng ký tài khoản thành công.",
            data: {
                user: result.user,
                expiresAt: result.session.expiresAt,
            },
        });
    } catch (error) {
        next(error);
    }
}

/**
 * POST /api/auth/login
 */
export async function login(req, res, next) {
    try {
        const result = await loginUser(req.body, {
            ipAddress: req.ip,
            userAgent: req.get("user-agent") || null,
        });

        res.cookie(
            SESSION_COOKIE_NAME,
            result.session.token,
            getCookieOptions()
        );

        return res.status(200).json({
            success: true,
            message: "Đăng nhập thành công.",
            data: {
                user: result.user,
                expiresAt: result.session.expiresAt,
            },
        });
    } catch (error) {
        next(error);
    }
}

/**
 * POST /api/auth/logout
 */
export async function logout(req, res, next) {
    try {
        if (req.auth) {
            await logoutUser({
                sessionId: req.auth.session.sessionId,
                userId: req.auth.user.userId,
            });
        }

        res.clearCookie(
            SESSION_COOKIE_NAME,
            getCookieOptions()
        );

        return res.status(200).json({
            success: true,
            message: "Đăng xuất thành công.",
        });
    } catch (error) {
        next(error);
    }
}

/**
 * GET /api/auth/me
 */
export async function me(req, res, next) {
    try {
        return res.status(200).json({
            success: true,
            data: {
                user: req.auth.user,
                session: {
                    expiresAt: req.auth.session.expiresAt,
                },
            },
        });
    } catch (error) {
        next(error);
    }
}
