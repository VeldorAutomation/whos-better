/*
  # Seed Initial Achievements
  
  1. Creates base achievements for user milestones
    - First Goal: Complete your first goal
    - First Meal: Log your first meal
    - First Workout: Log your first workout
    - Goal Streak 7: Complete goals for 7 days in a row
    - Goal Streak 30: Complete goals for 30 days in a row
    - Social Butterfly: Join your first challenge
    - Team Player: Complete 5 challenges
    - Meal Master: Log 50 meals
    - Workout Warrior: Log 25 workouts
    - Goal Crusher: Complete 100 goals
*/

INSERT INTO achievements (code, name, description) VALUES
  ('first_goal', 'First Goal', 'Complete your first goal'),
  ('first_meal', 'First Meal', 'Log your first meal'),
  ('first_workout', 'First Workout', 'Log your first workout'),
  ('streak_7', '7 Day Streak', 'Complete goals for 7 days in a row'),
  ('streak_30', '30 Day Streak', 'Complete goals for 30 days in a row'),
  ('social_butterfly', 'Social Butterfly', 'Join your first challenge'),
  ('team_player', 'Team Player', 'Complete 5 challenges'),
  ('meal_master', 'Meal Master', 'Log 50 meals'),
  ('workout_warrior', 'Workout Warrior', 'Log 25 workouts'),
  ('goal_crusher', 'Goal Crusher', 'Complete 100 goals')
ON CONFLICT (code) DO NOTHING;
