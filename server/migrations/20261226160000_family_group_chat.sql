CREATE TABLE IF NOT EXISTS public.talkzy_family_group_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id bigint NOT NULL REFERENCES public.talkzy_families(family_id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message_text text NOT NULL CHECK (char_length(message_text) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS talkzy_family_group_messages_family_created_idx
  ON public.talkzy_family_group_messages(family_id, created_at DESC);
