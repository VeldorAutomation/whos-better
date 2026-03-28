/*
  # Fix Function Search Path Mutability

  ## Changes
    Update functions to use immutable search_path by:
    - Using fully qualified table names
    - Setting search_path to only include safe schemas
    - Removing dependency on public schema in search_path

  ## Functions Updated
    - search_profiles_fuzzy
    - check_and_award_achievements

  ## Security Improvements
    - Prevents search path manipulation attacks
    - Functions use explicit schema references
    - More secure function execution
*/

-- Fix search_profiles_fuzzy function with fully qualified names
CREATE OR REPLACE FUNCTION search_profiles_fuzzy(search_term text)
RETURNS TABLE (
  user_id uuid,
  username text,
  avatar_url text,
  similarity real
)
LANGUAGE sql
SECURITY DEFINER
SET search_path TO extensions, pg_temp
AS $$
  SELECT
    p.user_id,
    p.username,
    p.avatar_url,
    similarity(p.username, search_term) as sim
  FROM public.profiles p
  WHERE p.username % search_term
  ORDER BY sim DESC
  LIMIT 20;
$$;

-- Fix check_and_award_achievements function with fully qualified names
CREATE OR REPLACE FUNCTION check_and_award_achievements()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO pg_temp
AS $$
DECLARE
  user_record RECORD;
  achievement_record RECORD;
  xp_multiplier DECIMAL;
BEGIN
  FOR user_record IN SELECT user_id, total_xp FROM public.profiles LOOP
    FOR achievement_record IN 
      SELECT a.id, a.xp_requirement, a.xp_reward
      FROM public.achievements a
      WHERE NOT EXISTS (
        SELECT 1 FROM public.user_achievements ua
        WHERE ua.user_id = user_record.user_id
        AND ua.achievement_id = a.id
      )
    LOOP
      IF user_record.total_xp >= achievement_record.xp_requirement THEN
        xp_multiplier := 1.0;
        
        IF EXISTS (
          SELECT 1 FROM public.stripe_subscriptions
          WHERE customer_id IN (
            SELECT customer_id FROM public.stripe_customers 
            WHERE user_id = user_record.user_id
          )
          AND status = 'active'
        ) THEN
          xp_multiplier := 1.25;
        END IF;

        INSERT INTO public.user_achievements (user_id, achievement_id)
        VALUES (user_record.user_id, achievement_record.id);

        UPDATE public.profiles
        SET total_xp = total_xp + (achievement_record.xp_reward * xp_multiplier)
        WHERE user_id = user_record.user_id;
      END IF;
    END LOOP;
  END LOOP;
END;
$$;
