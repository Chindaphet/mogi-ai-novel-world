import { Router } from "express";

import { requireAuth } from "../../auth/middleware/auth.middleware.js";

import {
    getHistory,
    sendMessage,
    clearHistory,
    listConversations,
    createConversation,
    deleteConversation,
} from "../controllers/conversation.controller.js";

const router = Router();

// All conversation endpoints require authentication.
router.use(requireAuth);
router.get("/", listConversations);
router.post("/:characterId", createConversation);

// GET /api/conversations/:characterId
router.get("/:characterId", getHistory);

// POST /api/conversations/:characterId/messages
router.post("/:characterId/messages", sendMessage);

// DELETE /api/conversations/:characterId
router.delete("/:characterId/:conversationId", deleteConversation);
router.delete("/:characterId", clearHistory);

export default router;
