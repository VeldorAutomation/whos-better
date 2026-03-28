/*
  # Add XP Reward to Achievements
  
  1. Changes
    - Add xp_reward column to achievements table
    - Update existing achievements with XP values
  
  2. XP Values
    - Easy achievements (first time actions): 20 XP
    - Medium achievements (7 day streak, 5 challenges): 50-75 XP
    - Hard achievements (50 meals, 25 workouts): 100 XP
    - Very hard achievements (30 day streak, 100 goals): 150-200 XP
*/

ALTER TABLE achievements 
ADD COLUMN IF NOT EXISTS xp_reward integer DEFAULT 0 NOT NULL;

UPDATE achievements SET xp_reward = 20 WHERE code = 'first_goal';
UPDATE achievements SET xp_reward = 20 WHERE code = 'first_meal';
UPDATE achievements SET xp_reward = 20 WHERE code = 'first_workout';
UPDATE achievements SET xp_reward = 20 WHERE code = 'social_butterfly';
UPDATE achievements SET xp_reward = 50 WHERE code = 'streak_7';
UPDATE achievements SET xp_reward = 75 WHERE code = 'team_player';
UPDATE achievements SET xp_reward = 100 WHERE code = 'meal_master';
UPDATE achievements SET xp_reward = 100 WHERE code = 'workout_warrior';
UPDATE achievements SET xp_reward = 150 WHERE code = 'streak_30';
UPDATE achievements SET xp_reward = 200 WHERE code = 'goal_crusher';
