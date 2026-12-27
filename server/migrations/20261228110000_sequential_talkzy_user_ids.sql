-- Sequential TALKZY user IDs.
-- Existing IDs are preserved; the next allocation starts above every current ID.
CREATE SEQUENCE IF NOT EXISTS public.talkzy_id_sequence
  START WITH 1000000 INCREMENT BY 1 MINVALUE 1000000 NO CYCLE;

SELECT setval(
  'public.talkzy_id_sequence',
  GREATEST(
    COALESCE(
      (SELECT MAX(talkzy_id::bigint)
       FROM public.talkzy_profiles
       WHERE talkzy_id ~ '^[0-9]+$'),
      1000000
    ),
    (SELECT last_value FROM public.talkzy_id_sequence)
  ),
  true
);
