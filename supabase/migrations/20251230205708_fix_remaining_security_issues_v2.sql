/*
  # Fix Remaining Security and Performance Issues
  
  1. Add Missing Foreign Key Indexes
    - Add indexes for all unindexed foreign keys across multiple tables
    - Improves query performance for joins and foreign key lookups
  
  2. Remove Unused Indexes
    - Remove indexes that are not being used to reduce storage and maintenance overhead
  
  3. Fix Function Search Paths
    - Add stable search_path to all functions to prevent security issues
    - Makes functions immutable with respect to search_path
    - Prevents potential schema-based attacks
*/

-- Add missing foreign key indexes for optimal query performance
CREATE INDEX IF NOT EXISTS idx_challenge_participants_user_id ON challenge_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_challenge_progress_updates_user_id ON challenge_progress_updates(user_id);
CREATE INDEX IF NOT EXISTS idx_challenges_created_by ON challenges(created_by);
CREATE INDEX IF NOT EXISTS idx_direct_messages_receiver_id ON direct_messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_group_id ON group_messages(group_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_proof_id ON group_messages(proof_id);
CREATE INDEX IF NOT EXISTS idx_group_messages_user_id ON group_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_groups_owner_id ON groups(owner_id);
CREATE INDEX IF NOT EXISTS idx_meal_plans_user_id ON meal_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_proofs_daily_goal_instance_id ON proofs(daily_goal_instance_id);
CREATE INDEX IF NOT EXISTS idx_proofs_goal_id ON proofs(goal_id);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe_id ON recipe_ingredients(recipe_id);
CREATE INDEX IF NOT EXISTS idx_recipes_user_id ON recipes(user_id);
CREATE INDEX IF NOT EXISTS idx_user_achievements_achievement_id ON user_achievements(achievement_id);

-- Remove unused indexes that are adding overhead
DROP INDEX IF EXISTS idx_proofs_user_id;
DROP INDEX IF EXISTS idx_training_goals_workout_type_id;
DROP INDEX IF EXISTS idx_training_sessions_workout_type_id;

-- Drop existing functions before recreating with proper search_path
DROP FUNCTION IF EXISTS get_unread_notifications(uuid);
DROP FUNCTION IF EXISTS mark_messages_read(uuid, text, text);
DROP FUNCTION IF EXISTS search_profiles_fuzzy(text, uuid);
DROP FUNCTION IF EXISTS check_and_award_achievements(uuid);

-- Fix get_unread_notifications function
CREATE FUNCTION get_unread_notifications(p_user_id uuid)
RETURNS TABLE (
  unread_messages integer,
  unread_group_messages integer,
  pending_friend_requests integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  INSERT INTO unread_notifications (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN QUERY
  SELECT 
    un.unread_messages,
    un.unread_group_messages,
    un.pending_friend_requests
  FROM unread_notifications un
  WHERE un.user_id = p_user_id;
END;
$$;

-- Fix mark_messages_read function
CREATE FUNCTION mark_messages_read(
  p_user_id uuid,
  p_chat_id text,
  p_chat_type text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF p_chat_type = 'friend' THEN
    UPDATE direct_messages
    SET is_read = true
    WHERE receiver_id = p_user_id
      AND sender_id::text = p_chat_id
      AND is_read = false;
  ELSE
    UPDATE group_messages
    SET is_read = true
    WHERE group_id::text = p_chat_id
      AND user_id != p_user_id
      AND is_read = false;
  END IF;
END;
$$;

-- Fix search_profiles_fuzzy function
CREATE FUNCTION search_profiles_fuzzy(
  search_term text,
  current_user_id uuid
)
RETURNS TABLE (
  user_id uuid,
  username text,
  similarity_score real
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.user_id,
    p.username,
    CASE 
      WHEN LOWER(p.username) = LOWER(search_term) THEN 1.0
      WHEN LOWER(p.username) LIKE LOWER(search_term) || '%' THEN 0.9
      WHEN LOWER(p.username) LIKE '%' || LOWER(search_term) || '%' THEN 0.8
      ELSE similarity(p.username, search_term)
    END::real AS similarity_score
  FROM profiles p
  WHERE p.user_id != current_user_id
    AND (
      LOWER(p.username) LIKE '%' || LOWER(search_term) || '%'
      OR similarity(p.username, search_term) > 0.3
    )
  ORDER BY similarity_score DESC, p.username ASC
  LIMIT 20;
END;
$$;

-- Fix check_and_award_achievements function
CREATE FUNCTION check_and_award_achievements(p_user_id uuid)
RETURNS TABLE(achievement_code text, achievement_name text, achievement_description text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_completed_goals int;
  v_total_meals int;
  v_total_workouts int;
  v_challenges_joined int;
  v_streak_days int;
  v_achievement_id uuid;
BEGIN
  SELECT 
    (SELECT COUNT(*) FROM daily_goal_instances WHERE user_id = p_user_id AND status = 'completed'),
    (SELECT COUNT(*) FROM meals WHERE user_id = p_user_id),
    (SELECT COUNT(*) FROM training_sessions WHERE user_id = p_user_id),
    (SELECT COUNT(*) FROM challenge_participants WHERE user_id = p_user_id),
    COALESCE(streak_days, 0)
  INTO v_completed_goals, v_total_meals, v_total_workouts, v_challenges_joined, v_streak_days
  FROM profiles
  WHERE user_id = p_user_id;

  IF v_completed_goals >= 1 THEN
    SELECT id INTO v_achievement_id FROM achievements WHERE code = 'first_goal';
    INSERT INTO user_achievements (user_id, achievement_id)
    VALUES (p_user_id, v_achievement_id)
    ON CONFLICT DO NOTHING;
  END IF;

  IF v_total_meals >= 1 THEN
    SELECT id INTO v_achievement_id FROM achievements WHERE code = 'first_meal';
    INSERT INTO user_achievements (user_id, achievement_id)
    VALUES (p_user_id, v_achievement_id)
    ON CONFLICT DO NOTHING;
  END IF;

  IF v_total_workouts >= 1 THEN
    SELECT id INTO v_achievement_id FROM achievements WHERE code = 'first_workout';
    INSERT INTO user_achievements (user_id, achievement_id)
    VALUES (p_user_id, v_achievement_id)
    ON CONFLICT DO NOTHING;
  END IF;

  IF v_streak_days >= 7 THEN
    SELECT id INTO v_achievement_id FROM achievements WHERE code = 'streak_7';
    INSERT INTO user_achievements (user_id, achievement_id)
    VALUES (p_user_id, v_achievement_id)
    ON CONFLICT DO NOTHING;
  END IF;

  IF v_streak_days >= 30 THEN
    SELECT id INTO v_achievement_id FROM achievements WHERE code = 'streak_30';
    INSERT INTO user_achievements (user_id, achievement_id)
    VALUES (p_user_id, v_achievement_id)
    ON CONFLICT DO NOTHING;
  END IF;

  IF v_challenges_joined >= 1 THEN
    SELECT id INTO v_achievement_id FROM achievements WHERE code = 'social_butterfly';
    INSERT INTO user_achievements (user_id, achievement_id)
    VALUES (p_user_id, v_achievement_id)
    ON CONFLICT DO NOTHING;
  END IF;

  IF v_challenges_joined >= 5 THEN
    SELECT id INTO v_achievement_id FROM achievements WHERE code = 'team_player';
    INSERT INTO user_achievements (user_id, achievement_id)
    VALUES (p_user_id, v_achievement_id)
    ON CONFLICT DO NOTHING;
  END IF;

  IF v_total_meals >= 50 THEN
    SELECT id INTO v_achievement_id FROM achievements WHERE code = 'meal_master';
    INSERT INTO user_achievements (user_id, achievement_id)
    VALUES (p_user_id, v_achievement_id)
    ON CONFLICT DO NOTHING;
  END IF;

  IF v_total_workouts >= 25 THEN
    SELECT id INTO v_achievement_id FROM achievements WHERE code = 'workout_warrior';
    INSERT INTO user_achievements (user_id, achievement_id)
    VALUES (p_user_id, v_achievement_id)
    ON CONFLICT DO NOTHING;
  END IF;

  IF v_completed_goals >= 100 THEN
    SELECT id INTO v_achievement_id FROM achievements WHERE code = 'goal_crusher';
    INSERT INTO user_achievements (user_id, achievement_id)
    VALUES (p_user_id, v_achievement_id)
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN QUERY
  SELECT a.code, a.name, a.description
  FROM user_achievements ua
  JOIN achievements a ON ua.achievement_id = a.id
  WHERE ua.user_id = p_user_id;
END;
$$;