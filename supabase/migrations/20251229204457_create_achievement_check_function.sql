/*
  # Achievement Check and Award Function
  
  1. Function: check_and_award_achievements
    - Checks user progress against achievement criteria
    - Awards achievements that haven't been unlocked yet
    - Returns list of newly awarded achievements
  
  2. Achievement Criteria:
    - first_goal: 1+ completed goals
    - first_meal: 1+ meals logged
    - first_workout: 1+ workouts logged
    - streak_7: 7+ day streak
    - streak_30: 30+ day streak
    - social_butterfly: 1+ challenge joined
    - team_player: 5+ challenges completed
    - meal_master: 50+ meals logged
    - workout_warrior: 25+ workouts logged
    - goal_crusher: 100+ goals completed
*/

CREATE OR REPLACE FUNCTION check_and_award_achievements(p_user_id uuid)
RETURNS TABLE(achievement_code text, achievement_name text, achievement_description text)
LANGUAGE plpgsql
SECURITY DEFINER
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
