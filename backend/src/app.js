import express from "express";
import { env } from "./config/env.js";
import authRoutes from "./modules/auth/routes/auth.routes.js";
import conversationRoutes from "./modules/conversations/routes/conversation.routes.js";

const app = express();

// CORS Configuration
const allowedOrigins = new Set([
    "http://127.0.0.1:6616",
]);

app.use((req, res, next) => {
    const origin = req.headers.origin;

    if (origin && allowedOrigins.has(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Credentials", "true");
        res.setHeader("Vary", "Origin");
    }

    if (req.method === "OPTIONS") {
        if (!origin || !allowedOrigins.has(origin)) {
            return res.sendStatus(403);
        }

        res.setHeader(
            "Access-Control-Allow-Methods",
            "GET, POST, DELETE, OPTIONS"
        );

        res.setHeader(
            "Access-Control-Allow-Headers",
            "Content-Type"
        );

        res.setHeader("Access-Control-Max-Age", "86400");

        return res.sendStatus(204);
    }

    next();
});

// Parse incoming JSON requests
app.use(express.json({ limit: "10kb" }));

// Basic API information
app.get(env.API_PREFIX, (req, res) => {
    res.json({
        success: true,
        message: "Chào mừng đến với API MOGI",
    });
});

// Authentication routes
app.use(`${env.API_PREFIX}/auth`, authRoutes);

// Conversation routes
app.use(`${env.API_PREFIX}/conversations`, conversationRoutes);

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Không tìm thấy đường dẫn API",
    });
});

// Centralized error handler
app.use((err, req, res, next) => {
    console.error(err);

    const isDuplicate = err.code === "23505";
    const status = isDuplicate ? 409 : (err.status || 500);

    const message = isDuplicate
        ? "Tên người dùng hoặc email đã tồn tại."
        : status < 500
            ? err.message
            : "Lỗi máy chủ nội bộ";

    res.status(status).json({
        success: false,
        message,
    });
});

export default app;