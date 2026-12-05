-- Decision Q-06 (2026-12): the two spellings of the non-binary gender used by OPPORTUNITY 1.x
-- ('nonbinary' in the questionnaire, 'non_binary' in the response edit form) are unified as 'nonbinary'.
-- Existing rows are converted and the constraint no longer accepts 'non_binary'.
-- Future imports of 1.x data must map 'non_binary' → 'nonbinary'.
update public.responses set gender = 'nonbinary' where gender = 'non_binary';

alter table public.responses drop constraint if exists responses_gender_check;
alter table public.responses add constraint responses_gender_check
  check (gender in ('male', 'female', 'nonbinary'));
