CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE TABLE public.talkzy_moments (
  id uuid PRIMARY KEY,
  author_id uuid NOT NULL REFERENCES auth.users(id),
  gift_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.talkzy_gift_catalog (
  gift_key text PRIMARY KEY,
  gift_name text NOT NULL UNIQUE,
  moment_price bigint NOT NULL DEFAULT 60000 CHECK (moment_price = 60000),
  active boolean NOT NULL DEFAULT true,
  image_url text,
  sort_order integer NOT NULL DEFAULT 0
);
CREATE TABLE public.talkzy_moment_gifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  moment_id uuid NOT NULL REFERENCES public.talkzy_moments(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  gift_name text NOT NULL CHECK (gift_name IN ('Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box')),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 7777),
  unit_price bigint NOT NULL CHECK (unit_price = 60000),
  total_coins bigint NOT NULL CHECK (total_coins = quantity * unit_price),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.talkzy_wallets (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id),
  balance bigint NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.talkzy_coin_ledger (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  amount bigint NOT NULL,
  balance_after bigint NOT NULL,
  event_type text NOT NULL,
  reference_id uuid NOT NULL,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO auth.users(id) VALUES
('11111111-1111-4111-8111-111111111111'),
('22222222-2222-4222-8222-222222222222');
INSERT INTO public.talkzy_moments(id,author_id) VALUES
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','22222222-2222-4222-8222-222222222222');
INSERT INTO public.talkzy_gift_catalog(gift_key,gift_name,moment_price,active,sort_order)
VALUES ('rose','Rose',60000,true,1),('heart','Heart',90000,true,2);
INSERT INTO public.talkzy_wallets(user_id,balance) VALUES
('11111111-1111-4111-8111-111111111111',1000000),
('22222222-2222-4222-8222-222222222222',0);
