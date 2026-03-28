/*
  # Apply Premium Boost to Achievement XP
  
  1. Changes
    - Modified check_and_award_achievements function
    - Now checks if user has active premium subscription
    - Applies 20% XP boost for premium users
  
  2. Behavior
    - Checks subscription status via stripe tables
    - Awards base XP + 20% bonus if user is premium
    - Non-premium users get base XP only
*/

DROP FUNCTION IF EXISTS check_and_award_achievements(uuid);

CREATE FUNCTION check_and_award_achievements(p_user_id uuid)
RETURNS TABLE(achievement_code text, achievement_name text, achievement_description text, xp_reward integer)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_completed_goals int;
  v_total_meals int;
  v_total_workouts int;
  v_challenges_joined int;
  v_streak_days int;
  v_achievement record;
  v_newly_unlocked boolean;
  v_is_premium boolean;
  v_final_xp integer;
BEGIN
  -- Check if user has active premium subscription
  SELECT EXISTS (
    SELECT 1 
    FROM stripe_customers sc
    JOIN stripe_subscriptions ss ON sc.customer_id = ss.customer_id
    WHERE sc.user_id = p_user_id 
    AND sc.deleted_at IS NULL
    AND ss.deleted_at IS NULL
    AND ss.status IN ('active', 'trialing')
  ) INTO v_is_premium;

  SELECT 
    (SELECT COUNT(*) FROM daily_goal_instances WHERE user_id = p_user_id AND status = 'completed'),
    (SELECT COUNT(*) FROM meals WHERE user_id = p_user_id),
    (SELECT COUNT(*) FROM training_sessions WHERE user_id = p_user_id),
    (SELECT COUNT(*) FROM challenge_participants WHERE user_id = p_user_id),
    COALESCE(streak_days, 0)
  INTO v_completed_goals, v_total_meals, v_total_workouts, v_challenges_joined, v_streak_days
  FROM profiles
  WHERE user_id = p_user_id;

  FOR v_achievement IN 
    SELECT a.id, a.code, a.name, a.description, a.xp_reward FROM achievements a
  LOOP
    v_newly_unlocked := false;
    
    IF (v_achievement.code = 'first_goal' AND v_completed_goals >= 1) OR
       (v_achievement.code = 'first_meal' AND v_total_meals >= 1) OR
       (v_achievement.code = 'first_workout' AND v_total_workouts >= 1) OR
       (v_achievement.code = 'streak_7' AND v_streak_days >= 7) OR
       (v_achievement.code = 'streak_30' AND v_streak_days >= 30) OR
       (v_achievement.code = 'social_butterfly' AND v_challenges_joined >= 1) OR
       (v_achievement.code = 'team_player' AND v_challenges_joined >= 5) OR
       (v_achievement.code = 'meal_master' AND v_total_meals >= 50) OR
       (v_achievement.code = 'workout_warrior' AND v_total_workouts >= 25) OR
       (v_achievement.code = 'goal_crusher' AND v_completed_goals >= 100) THEN
      
      INSERT INTO user_achievements (user_id, achievement_id)
      VALUES (p_user_id, v_achievement.id)
      ON CONFLICT DO NOTHING
      RETURNING true INTO v_newly_unlocked;
      
      IF v_newly_unlocked THEN
        -- Apply premium boost if user is premium
        IF v_is_premium THEN
          v_final_xp := ROUND(v_achievement.xp_reward * 1.2);
        ELSE
          v_final_xp := v_achievement.xp_reward;
        END IF;
        
        UPDATE profiles 
        SET total_xp = COALESCE(total_xp, 0) + v_final_xp
        WHERE user_id = p_user_id;
      END IF;
    END IF;
  END LOOP;

  RETURN QUERY
  SELECT a.code, a.name, a.description, a.xp_reward
  FROM user_achievements ua
  JOIN achievements a ON ua.achievement_id = a.id
  WHERE ua.user_id = p_user_id
  ORDER BY ua.unlocked_at DESC;
END;
$$;
