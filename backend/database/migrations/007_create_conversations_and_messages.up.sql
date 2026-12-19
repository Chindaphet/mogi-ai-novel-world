
-- ============================================
-- MOGI - Migration 007
-- Create Conversations and Conversation Messages
-- ============================================

BEGIN;

-- 1. Conversations
CREATE TABLE public.conversations (
    conversation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL,

    character_id VARCHAR(30) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT conversations_user_fk
        FOREIGN KEY (user_id)
        REFERENCES public.users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT conversations_character_id_check
        CHECK (character_id IN ('aria', 'leon', 'ethan'))
);

-- 2. Conversation Messages
CREATE TABLE public.conversation_messages (
    message_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    conversation_id UUID NOT NULL,

    sender VARCHAR(20) NOT NULL,

    content TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT conversation_messages_conversation_fk
        FOREIGN KEY (conversation_id)
        REFERENCES public.conversations(conversation_id)
        ON DELETE CASCADE,

    CONSTRAINT conversation_messages_sender_check
        CHECK (sender IN ('USER', 'CHARACTER'))
);

-- 3. Indexes
CREATE INDEX idx_conversations_user_character_updated
    ON public.conversations (
        user_id,
        character_id,
        updated_at DESC
    );

CREATE INDEX idx_conversation_messages_conversation_created
    ON public.conversation_messages (
        conversation_id,
        created_at,
        message_id
    );

COMMIT;
