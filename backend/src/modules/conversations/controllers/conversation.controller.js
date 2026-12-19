import {
    getConversationHistory,
    sendConversationMessage,
    clearConversationHistory,
    getUserConversationList,
    createNewConversation,
    deleteSingleConversation,

} from "../services/conversation.service.js";

function getAuthenticatedUserId(req) {
    return req.auth?.user?.userId;
}

export async function listConversations(req, res, next) {
    try {
        const userId = getAuthenticatedUserId(req);

        const conversations = await getUserConversationList(userId);

        res.status(200).json({
            success: true,
            message: "Conversation list retrieved successfully.",
            data: {
                conversations,
            },
        });
    } catch (error) {
        next(error);
    }
}

export async function createConversation(req, res, next) {
    try {
        const userId = getAuthenticatedUserId(req);
        const { characterId } = req.params;

        const conversation = await createNewConversation(
            userId,
            characterId
        );

        res.status(201).json({
            success: true,
            message: "Conversation created successfully.",
            data: {
                conversation,
            },
        });
    } catch (error) {
        next(error);
    }
}
export async function getHistory(req, res, next) {
    try {
        const userId = getAuthenticatedUserId(req);
        const { characterId } = req.params;
        const { conversationId } = req.query;

        const result = await getConversationHistory(
            userId,
            characterId,
            conversationId ?? null
        );

        res.status(200).json({
            success: true,
            message: "Conversation history retrieved successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

export async function sendMessage(req, res, next) {
    try {
        const userId = getAuthenticatedUserId(req);
        const { characterId } = req.params;
        const { content, conversationId } = req.body ?? {};

        const result = await sendConversationMessage(
            userId,
            characterId,
            content,
            conversationId ?? null
        );

        res.status(201).json({
            success: true,
            message: "Message sent successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

export async function deleteConversation(req, res, next) {
    try {
        const userId = getAuthenticatedUserId(req);
        const { characterId, conversationId } = req.params;

        const result = await deleteSingleConversation(
            userId,
            characterId,
            conversationId
        );

        res.status(200).json({
            success: true,
            message: "Conversation deleted successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}
export async function clearHistory(req, res, next) {
    try {
        const userId = getAuthenticatedUserId(req);
        const { characterId } = req.params;

        const result = await clearConversationHistory(
            userId,
            characterId
        );

        res.status(200).json({
            success: true,
            message: "Conversation history cleared successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}
