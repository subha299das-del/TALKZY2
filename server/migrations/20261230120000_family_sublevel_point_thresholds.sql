-- Apply the approved fixed cumulative Family Points thresholds for all 25 sublevels.
-- These values are consumed by the existing family progression API and UI.
UPDATE public.talkzy_family_level_config AS cfg
SET required_total_gold = v.required_total_gold,
    updated_at = now()
FROM (VALUES
  (1,  'Bronze I',       2000000::bigint),
  (2,  'Bronze II',      4000000::bigint),
  (3,  'Bronze III',     6000000::bigint),
  (4,  'Bronze IV',      8000000::bigint),
  (5,  'Bronze V',      10000000::bigint),
  (6,  'Silver I',      15000000::bigint),
  (7,  'Silver II',     20000000::bigint),
  (8,  'Silver III',    25000000::bigint),
  (9,  'Silver IV',     30000000::bigint),
  (10, 'Silver V',      35000000::bigint),
  (11, 'Amethyst I',    45000000::bigint),
  (12, 'Amethyst II',   55000000::bigint),
  (13, 'Amethyst III',  65000000::bigint),
  (14, 'Amethyst IV',   75000000::bigint),
  (15, 'Amethyst V',    85000000::bigint),
  (16, 'Gold I',       100000000::bigint),
  (17, 'Gold II',      120000000::bigint),
  (18, 'Gold III',     140000000::bigint),
  (19, 'Gold IV',      160000000::bigint),
  (20, 'Gold V',       180000000::bigint),
  (21, 'Obsidian I',   200000000::bigint),
  (22, 'Obsidian II',  225000000::bigint),
  (23, 'Obsidian III', 250000000::bigint),
  (24, 'Obsidian IV',  275000000::bigint),
  (25, 'Obsidian V',   300000000::bigint)
) AS v(level_order, level_name, required_total_gold)
WHERE cfg.level_order = v.level_order
  AND cfg.level_name = v.level_name;

-- Fail the migration if any of the 25 expected configuration rows is missing.
DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.talkzy_family_level_config
      WHERE level_order BETWEEN 1 AND 25) <> 25 THEN
    RAISE EXCEPTION 'Family level configuration must contain all 25 sublevels';
  END IF;
END $$;
