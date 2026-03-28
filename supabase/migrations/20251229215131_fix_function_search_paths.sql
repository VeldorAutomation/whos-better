/*
  # Fix Function Search Paths

  ## Changes
    Add SECURITY DEFINER and set search_path for functions to prevent search path manipulation attacks

  ## Functions Updated
    - update_nutrition_goals_updated_at
    - update_training_goals_updated_at
    - update_training_sessions_updated_at
    - search_profiles_fuzzy
    - check_and_award_achievements

  ## Security Improvements
    - SECURITY DEFINER ensures functions run with creator privileges
    - SET search_path prevents search path manipulation attacks
    - Functions are isolated from caller's search path
*/

-- Fix update_nutrition_goals_updated_at function
CREATE OR REPLACE FUNCTION update_nutrition_goals_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Fix update_training_goals_updated_at function
CREATE OR REPLACE FUNCTION update_training_goals_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Fix update_training_sessions_updated_at function
CREATE OR REPLACE FUNCTION update_training_sessions_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Fix search_profiles_fuzzy function
-- Uses pg_trgm extension which is currently in public schema
CREATE OR REPLACE FUNCTION search_profiles_fuzzy(search_term text)
RETURNS TABLE (
  user_id uuid,
  username text,
  avatar_url text,
  similarity real
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    p.user_id,
    p.username,
    p.avatar_url,
    similarity(p.username, search_term) as sim
  FROM profiles p
  WHERE p.username % search_term
  ORDER BY sim DESC
  LIMIT 20;
$$;

-- Fix check_and_award_achievements function
CREATE OR REPLACE FUNCTION check_and_award_achievements()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  user_record RECORD;
  achievement_record RECORD;
  xp_multiplier DECIMAL;
BEGIN
  FOR user_record IN SELECT user_id, total_xp FROM profiles LOOP
    FOR achievement_record IN 
      SELECT a.id, a.xp_requirement, a.xp_reward
      FROM achievements a
      WHERE NOT EXISTS (
        SELECT 1 FROM user_achievements ua
        WHERE ua.user_id = user_record.user_id
        AND ua.achievement_id = a.id
      )
    LOOP
      IF user_record.total_xp >= achievement_record.xp_requirement THEN
        xp_multiplier := 1.0;
        
        IF EXISTS (
          SELECT 1 FROM stripe_subscriptions
          WHERE customer_id IN (
            SELECT customer_id FROM stripe_customers 
            WHERE user_id = user_record.user_id
          )
          AND status = 'active'
        ) THEN
          xp_multiplier := 1.25;
        END IF;

        INSERT INTO user_achievements (user_id, achievement_id)
        VALUES (user_record.user_id, achievement_record.id);

        UPDATE profiles
        SET total_xp = total_xp + (achievement_record.xp_reward * xp_multiplier)
        WHERE user_id = user_record.user_id;
      END IF;
    END LOOP;
  END LOOP;
END;
$$;
