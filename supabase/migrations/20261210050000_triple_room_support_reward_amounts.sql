-- Triple Room Support payout amounts while preserving trophy thresholds and admin counts.
update public.talkzy_room_support_reward_rules
set owner_reward = owner_reward * 3,
    admin_total = admin_total * 3,
    admin_reward_low = admin_reward_low * 3,
    admin_reward_high = admin_reward_high * 3;
