import { pool } from "../../../config/database.js";
import { generateCharacterReply } from "../../ai/services/gemini.service.js";

import {
    findLatestConversation,
    createConversation,
    findConversationMessages,
    createConversationMessage,
    updateConversationTimestamp,
    deleteUserCharacterConversations,
    findUserConversations,
    findConversationById,
    deleteConversationById,
} from "../repositories/conversation.repository.js";

const ALLOWED_CHARACTERS = ["aria", "leon", "ethan"];

export class ConversationError extends Error {
    constructor(message, status = 400) {
        super(message);
        this.name = "ConversationError";
        this.status = status;
    }
}

function validateCharacterId(characterId) {
    if (!ALLOWED_CHARACTERS.includes(characterId)) {
        throw new ConversationError("ID nhân vật không hợp lệ.", 400);
    }
}

function validateUserId(userId) {
    if (typeof userId !== "string" || !userId.trim()) {
        throw new ConversationError("Yêu cầu xác thực.", 401);
    }
}

function validateConversationId(conversationId) {
    if (
        typeof conversationId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(conversationId)
    ) {
        throw new ConversationError("ID cuộc trò chuyện không hợp lệ.", 400);
    }
}
function validateMessage(content) {
    if (typeof content !== "string" || !content.trim()) {
        throw new ConversationError("Tin nhắn không được để trống.", 400);
    }

    const normalized = content.trim();

    if (normalized.length > 5000) {
        throw new ConversationError(
            "Tin nhắn không được vượt quá 5000 ký tự.",
            400
        );
    }

    return normalized;
}

async function getOrCreateConversation(userId, characterId, db = pool) {
    let conversation = await findLatestConversation(
        userId,
        characterId,
        db
    );

    if (!conversation) {
        conversation = await createConversation(
            userId,
            characterId,
            db
        );
    }

    return conversation;
}

export async function getConversationHistory(
    userId,
    characterId,
    conversationId = null
) {
    validateUserId(userId);
    validateCharacterId(characterId);

    let conversation;

    if (conversationId !== null) {
        validateConversationId(conversationId);

        conversation = await findConversationById(
            userId,
            characterId,
            conversationId
        );

        if (!conversation) {
            throw new ConversationError("Không tìm thấy cuộc trò chuyện.", 404);
        }
    } else {
        conversation = await findLatestConversation(
            userId,
            characterId
        );
    }

    if (!conversation) {
        return {
            conversation: null,
            messages: [],
        };
    }

    const messages = await findConversationMessages(
        conversation.conversation_id
    );

    return {
        conversation,
        messages,
    };
}

export async function sendConversationMessage(
    userId,
    characterId,
    content,
    conversationId = null
) {
    validateUserId(userId);
    validateCharacterId(characterId);

    const normalizedContent = validateMessage(content);

    let existingConversation;

    if (conversationId !== null) {
        validateConversationId(conversationId);

        existingConversation = await findConversationById(
            userId,
            characterId,
            conversationId
        );

        if (!existingConversation) {
            throw new ConversationError("Không tìm thấy cuộc trò chuyện.", 404);
        }
    } else {
        // Backward compatibility for the existing chat page.
        existingConversation = await findLatestConversation(
            userId,
            characterId
        );
    }

    let history = [];

    if (existingConversation) {
        history = await findConversationMessages(
            existingConversation.conversation_id
        );
    }

    // Generate the AI reply using only the selected room's history.
    let replyContent;

    try {
        replyContent = await generateCharacterReply(
            characterId,
            history,
            normalizedContent
        );
    } catch {
        throw new ConversationError(
            "The AI character is temporarily unavailable. Please try again.",
            503
        );
    }

    if (typeof replyContent !== "string" || !replyContent.trim()) {
        throw new ConversationError(
            "The AI character returned an empty response. Please try again.",
            503
        );
    }

    // Save both messages together only after Gemini succeeds.
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const conversation = existingConversation ??
            await getOrCreateConversation(userId, characterId, client);

        const userMessage = await createConversationMessage(
            conversation.conversation_id,
            "USER",
            normalizedContent,
            client
        );

        const characterMessage = await createConversationMessage(
            conversation.conversation_id,
            "CHARACTER",
            replyContent.trim(),
            client
        );

        await updateConversationTimestamp(
            conversation.conversation_id,
            client
        );

        await client.query("COMMIT");

        return {
            conversationId: conversation.conversation_id,
            messages: [userMessage, characterMessage],
            replyType: "GEMINI",
        };
    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            console.error(
                "Conversation transaction rollback failed:",
                rollbackError.message
            );
        }

        throw error;
    } finally {
        client.release();
    }
}

export async function deleteSingleConversation(
    userId,
    characterId,
    conversationId
) {
    validateUserId(userId);
    validateCharacterId(characterId);
    validateConversationId(conversationId);

    const deletedCount = await deleteConversationById(
        userId,
        characterId,
        conversationId
    );

    if (deletedCount === 0) {
        throw new ConversationError("Không tìm thấy cuộc trò chuyện.", 404);
    }

    return {
        deletedConversations: deletedCount,
    };
}
export async function clearConversationHistory(userId, characterId) {
    validateUserId(userId);
    validateCharacterId(characterId);

    const deletedCount = await deleteUserCharacterConversations(
        userId,
        characterId
    );

    return {
        deletedConversations: deletedCount,
    };
}

// ============================================================
// Chat List service functions
// ============================================================

export async function getUserConversationList(userId) {
    validateUserId(userId);

    return await findUserConversations(userId);
}

export async function createNewConversation(userId, characterId) {
    validateUserId(userId);
    validateCharacterId(characterId);

    return await createConversation(userId, characterId);
}
