-- 新词预习 (Lucas 2026-11-30, 游戏设计 三「手机复习页 · 单词快刷」): the phone also logs words it previewed
-- (result 'preview'); the game remembers them so their first fight opens with the writing.
alter table public.review_log drop constraint if exists review_log_result_check;
alter table public.review_log add constraint review_log_result_check check (result in ('clean', 'shaky', 'wrong', 'preview'));
