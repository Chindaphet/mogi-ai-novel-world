import { Router } from "express";

import {
    register,
    login,
    logout,
    me,
} from "../controllers/auth.controller.js";

import {
    requireAuth,
} from "../middleware/auth.middleware.js";

const router = Router();

// Public routes
router.post("/register", register);
router.post("/login", login);

// Protected routes
router.post("/logout", requireAuth, logout);
router.get("/me", requireAuth, me);

export default router;