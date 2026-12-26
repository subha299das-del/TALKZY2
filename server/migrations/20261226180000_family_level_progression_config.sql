-- Exact family level thresholds and privilege values transcribed from the supplied reference video.
CREATE TABLE IF NOT EXISTS public.talkzy_family_level_config (
  level_order SMALLINT PRIMARY KEY CHECK (level_order BETWEEN 1 AND 25),
  level_name TEXT NOT NULL UNIQUE,
  required_total_gold BIGINT NOT NULL CHECK (required_total_gold > 0),
  privileges JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO public.talkzy_family_level_config(level_order,level_name,required_total_gold,privileges)
SELECT ((g-1)*5+r), gname||' '||roman, target,
  CASE gname
    WHEN 'Bronze' THEN '{"member_limit":300,"admin_limit":10,"spin_jackpot":12000,"daily_spin_count":25,"nameplate":true,"flag":true}'::jsonb
    WHEN 'Silver' THEN '{"member_limit":400,"admin_limit":15,"spin_jackpot":25000,"daily_spin_count":50,"nameplate":true,"flag":true}'::jsonb
    WHEN 'Amethyst' THEN '{"member_limit":500,"admin_limit":20,"spin_jackpot":90000,"daily_spin_count":70,"nameplate":true,"flag":true}'::jsonb
    WHEN 'Gold' THEN '{"member_limit":600,"admin_limit":25,"spin_jackpot":100000,"daily_spin_count":85,"nameplate":true,"flag":true}'::jsonb
    WHEN 'Obsidian' THEN '{"member_limit":800,"admin_limit":30,"spin_jackpot":250000,"daily_spin_count":100,"nameplate":true,"flag":true}'::jsonb
  END
FROM (VALUES ('Bronze',1),('Silver',2),('Amethyst',3),('Gold',4),('Obsidian',5)) AS groups(gname,g)
CROSS JOIN (VALUES
 (1,'I',2000000::bigint),(2,'II',2000000::bigint),(3,'III',4000000::bigint),(4,'IV',6000000::bigint),(5,'V',8000000::bigint)
) AS ranks(r,roman,target)
WHERE gname='Bronze'
UNION ALL
SELECT ((g-1)*5+r), gname||' '||roman, target,
  CASE gname
    WHEN 'Silver' THEN '{"member_limit":400,"admin_limit":15,"spin_jackpot":25000,"daily_spin_count":50,"nameplate":true,"flag":true}'::jsonb
    WHEN 'Amethyst' THEN '{"member_limit":500,"admin_limit":20,"spin_jackpot":90000,"daily_spin_count":70,"nameplate":true,"flag":true}'::jsonb
    WHEN 'Gold' THEN '{"member_limit":600,"admin_limit":25,"spin_jackpot":100000,"daily_spin_count":85,"nameplate":true,"flag":true}'::jsonb
    ELSE '{"member_limit":800,"admin_limit":30,"spin_jackpot":250000,"daily_spin_count":100,"nameplate":true,"flag":true}'::jsonb
  END
FROM (VALUES ('Silver',2),('Amethyst',3),('Gold',4),('Obsidian',5)) AS groups(gname,g)
CROSS JOIN (VALUES
 (1,'I',12000000::bigint),(2,'II',16000000::bigint),(3,'III',22000000::bigint),(4,'IV',28000000::bigint),(5,'V',34000000::bigint)
) AS silver(r,roman,target)
WHERE gname='Silver'
UNION ALL
SELECT ((g-1)*5+r), gname||' '||roman, target,
  CASE gname
    WHEN 'Amethyst' THEN '{"member_limit":500,"admin_limit":20,"spin_jackpot":90000,"daily_spin_count":70,"nameplate":true,"flag":true}'::jsonb
    WHEN 'Gold' THEN '{"member_limit":600,"admin_limit":25,"spin_jackpot":100000,"daily_spin_count":85,"nameplate":true,"flag":true}'::jsonb
    ELSE '{"member_limit":800,"admin_limit":30,"spin_jackpot":250000,"daily_spin_count":100,"nameplate":true,"flag":true}'::jsonb
  END
FROM (VALUES ('Amethyst',3),('Gold',4),('Obsidian',5)) AS groups(gname,g)
CROSS JOIN (VALUES
 (1,'I',42000000::bigint),(2,'II',51000000::bigint),(3,'III',63000000::bigint),(4,'IV',75000000::bigint),(5,'V',90000000::bigint)
) AS amethyst(r,roman,target)
WHERE gname='Amethyst'
UNION ALL
SELECT ((g-1)*5+r), gname||' '||roman, target,
  CASE gname WHEN 'Gold' THEN '{"member_limit":600,"admin_limit":25,"spin_jackpot":100000,"daily_spin_count":85,"nameplate":true,"flag":true}'::jsonb
    ELSE '{"member_limit":800,"admin_limit":30,"spin_jackpot":250000,"daily_spin_count":100,"nameplate":true,"flag":true}'::jsonb END
FROM (VALUES ('Gold',4),('Obsidian',5)) AS groups(gname,g)
CROSS JOIN (VALUES
 (1,'I',108000000::bigint),(2,'II',133000000::bigint),(3,'III',157000000::bigint),(4,'IV',190000000::bigint),(5,'V',224000000::bigint)
) AS gold(r,roman,target)
WHERE gname='Gold'
UNION ALL
SELECT ((g-1)*5+r), gname||' '||roman, target,
 '{"member_limit":800,"admin_limit":30,"spin_jackpot":250000,"daily_spin_count":100,"nameplate":true,"flag":true}'::jsonb
FROM (VALUES ('Obsidian',5)) AS groups(gname,g)
CROSS JOIN (VALUES
 (1,'I',266000000::bigint),(2,'II',320000000::bigint),(3,'III',390000000::bigint),(4,'IV',470000000::bigint),(5,'V',566000000::bigint)
) AS obsidian(r,roman,target)
WHERE gname='Obsidian'
ON CONFLICT(level_order) DO UPDATE SET
 level_name=EXCLUDED.level_name,
 required_total_gold=EXCLUDED.required_total_gold,
 privileges=EXCLUDED.privileges,
 updated_at=now();
