-- Configurable 25-step family progression. Only the confirmed Bronze I target is seeded;
-- unconfirmed tier targets and privilege values remain NULL until supplied from the reference.
CREATE TABLE IF NOT EXISTS public.talkzy_family_level_config (
  level_order SMALLINT PRIMARY KEY CHECK (level_order BETWEEN 1 AND 25),
  level_name TEXT NOT NULL UNIQUE,
  required_total_gold BIGINT CHECK (required_total_gold IS NULL OR required_total_gold > 0),
  privileges JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO public.talkzy_family_level_config(level_order,level_name,required_total_gold)
SELECT ((g-1)*5+r), gname||' '||roman,
       CASE WHEN gname='Bronze' AND r=1 THEN 2000000 ELSE NULL END
FROM (VALUES ('Bronze',1),('Silver',2),('Amethyst',3),('Gold',4),('Obsidian',5)) AS groups(gname,g)
CROSS JOIN (VALUES (1,'I'),(2,'II'),(3,'III'),(4,'IV'),(5,'V')) AS ranks(r,roman)
ON CONFLICT(level_order) DO NOTHING;
