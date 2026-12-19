
-- ============================================
-- MOGI - Migration 007 DOWN
-- Rollback Conversations and Messages
-- ============================================

BEGIN;

DROP TABLE IF EXISTS public.conversation_messages;

DROP TABLE IF EXISTS public.conversations;

COMMIT;
