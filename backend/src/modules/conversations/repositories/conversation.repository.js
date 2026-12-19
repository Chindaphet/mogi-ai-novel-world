import { pool } from "../../../config/database.js";

export async function findLatestConversation(userId, characterId, db = pool) {
    const result = await db.query(
        `
        SELECT conversation_id, user_id, character_id, created_at, updated_at
        FROM public.conversations
        WHERE user_id = $1 AND character_id = $2
        ORDER BY updated_at DESC, created_at DESC
        LIMIT 1
        `,
        [userId, characterId]
    );

    return result.rows[0] ?? null;
}

export async function createConversation(userId, characterId, db = pool) {
    const result = await db.query(
        `
        INSERT INTO public.conversations (user_id, character_id)
        VALUES ($1, $2)
        RETURNING conversation_id, user_id, character_id, created_at, updated_at
        `,
        [userId, characterId]
    );

    return result.rows[0];
}

export async function findConversationMessages(conversationId, db = pool) {
    const result = await db.query(
        `
        SELECT message_id, conversation_id, sender, content, created_at
        FROM public.conversation_messages
        WHERE conversation_id = $1
        ORDER BY created_at ASC, message_id ASC
        `,
        [conversationId]
    );

    return result.rows;
}

export async function createConversationMessage(
    conversationId,
    sender,
    content,
    db = pool
) {
    const result = await db.query(
        `
        INSERT INTO public.conversation_messages (
            conversation_id, sender, content, created_at
        )
        VALUES ($1, $2, $3, clock_timestamp())
        RETURNING message_id, conversation_id, sender, content, created_at
        `,
        [conversationId, sender, content]
    );

    return result.rows[0];
}

export async function updateConversationTimestamp(conversationId, db = pool) {
    const result = await db.query(
        `
        UPDATE public.conversations
        SET updated_at = NOW()
        WHERE conversation_id = $1
        RETURNING conversation_id, updated_at
        `,
        [conversationId]
    );

    return result.rows[0] ?? null;
}

export async function deleteUserCharacterConversations(
    userId,
    characterId,
    db = pool
) {
    const result = await db.query(
        `
        DELETE FROM public.conversations
        WHERE user_id = $1 AND character_id = $2
        RETURNING conversation_id
        `,
        [userId, characterId]
    );

    return result.rowCount;
}
// ============================================================
// Chat List repository functions
// ============================================================

export async function findUserConversations(userId, db = pool) {
    const result = await db.query(
        `
        SELECT
            c.conversation_id,
            c.user_id,
            c.character_id,
            c.created_at,
            c.updated_at,
            COALESCE(first_message.content, 'New Chat') AS title,
            latest_message.content AS latest_message,
            latest_message.sender AS latest_sender,
            latest_message.created_at AS latest_message_at
        FROM public.conversations c
        LEFT JOIN LATERAL (
            SELECT content
            FROM public.conversation_messages
            WHERE conversation_id = c.conversation_id
              AND sender = 'USER'
            ORDER BY created_at ASC, message_id ASC
            LIMIT 1
        ) first_message ON TRUE
        LEFT JOIN LATERAL (
            SELECT content, sender, created_at
            FROM public.conversation_messages
            WHERE conversation_id = c.conversation_id
            ORDER BY created_at DESC, message_id DESC
            LIMIT 1
        ) latest_message ON TRUE
        WHERE c.user_id = $1
        ORDER BY c.updated_at DESC, c.created_at DESC
        `,
        [userId]
    );

    return result.rows;
}

export async function findConversationById(
    userId,
    characterId,
    conversationId,
    db = pool
) {
    const result = await db.query(
        `
        SELECT
            conversation_id,
            user_id,
            character_id,
            created_at,
            updated_at
        FROM public.conversations
        WHERE user_id = $1
          AND character_id = $2
          AND conversation_id = $3
        LIMIT 1
        `,
        [userId, characterId, conversationId]
    );

    return result.rows[0] ?? null;
}

export async function deleteConversationById(
    userId,
    characterId,
    conversationId,
    db = pool
) {
    const result = await db.query(
        `
        DELETE FROM public.conversations
        WHERE user_id = $1
          AND character_id = $2
          AND conversation_id = $3
        RETURNING conversation_id
        `,
        [userId, characterId, conversationId]
    );

    return result.rowCount;
}
