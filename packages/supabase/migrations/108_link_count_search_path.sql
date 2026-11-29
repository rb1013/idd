-- 108_link_count_search_path.sql
-- Fixes account deletion failing with: relation "tutorials" does not exist (42P01).
--
-- increment_ / decrement_tutorial_link_count (triggers on user_tutorials, migrations 010 / 022) say
-- `UPDATE tutorials …` without a schema and had no fixed search_path. From the app they run with the
-- normal search_path (public), so they worked. But deleting a login account goes through Supabase Auth,
-- which runs as its own role with search_path `auth`: the cascade removes the learner's user_tutorials
-- rows, the trigger fires, `tutorials` can't be found, and the whole account deletion is rolled back.
--
-- Fix: pin search_path = public on both functions (Supabase's recommended practice for SECURITY DEFINER
-- functions). Behaviour and data are unchanged. Safe to re-run. Run on West and East.

ALTER FUNCTION public.increment_tutorial_link_count() SET search_path = public;
ALTER FUNCTION public.decrement_tutorial_link_count() SET search_path = public;
